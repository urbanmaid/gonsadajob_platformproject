"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { apiRequest } from "./api";
import { getSupabase } from "./supabase";
import { useSession } from "../app/SessionProvider";

let revision = 0;
const listeners = new Set();
function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
function snapshot() { return revision; }
function serverSnapshot() { return 0; }

export async function request(path, options = {}) {
  const auth = getSupabase();
  const result = auth ? await auth.auth.getSession() : null;
  if (result?.error) throw result.error;
  const data = await apiRequest(path, { ...options, token: result?.data?.session?.access_token });
  if (options.method && options.method !== "GET") {
    revision += 1;
    listeners.forEach((listener) => listener());
  }
  return data;
}

export function useApi(path, { authenticated = false } = {}) {
  const { session, ready } = useSession();
  const dataRevision = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({ key: null, data: null, error: null });
  const token = session?.access_token;
  const enabled = ready && path !== null && (!authenticated || Boolean(token));
  const key = `${path}:${token || "guest"}:${version}:${dataRevision}`;
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    request(path, { signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setState({ key, data, error: null }); },
      (error) => { if (!controller.signal.aborted) setState({ key, data: null, error }); },
    );
    return () => controller.abort();
  }, [path, key, enabled]);
  return {
    data: enabled && state.key === key ? state.data : null,
    error: enabled && state.key === key ? state.error : null,
    loading: !ready || (enabled && state.key !== key),
    loginRequired: ready && authenticated && !token,
    reload: () => setVersion((value) => value + 1),
  };
}
