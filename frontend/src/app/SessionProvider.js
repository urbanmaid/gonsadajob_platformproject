"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getSupabase } from "../lib/supabase";

const Context = createContext({ session: null, ready: false });
export function useSession() { return useContext(Context); }
export default function SessionProvider({ children }) {
  const [state, setState] = useState({ session: null, ready: false });
  useEffect(() => {
    const client = getSupabase();
    if (!client) {
      queueMicrotask(() => setState({ session: null, ready: true }));
      return;
    }
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setState({ session, ready: true });
    });
    return () => subscription.unsubscribe();
  }, []);
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
