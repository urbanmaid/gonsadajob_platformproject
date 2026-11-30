export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// 사용자 식별은 요청 본문이 아닌 서버에서 검증하는 Bearer JWT로 한다.
export async function apiRequest(path, { token, body, headers, ...options } = {}) {
  let response;
  try {
    response = await fetch(`/api/v1${path}`, {
      ...options, cache: "no-store",
      headers: { ...headers, ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", 0);
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status === 401 ? "로그인이 필요하거나 만료되었습니다. 다시 로그인해 주세요."
      : data?.error?.message || "요청을 처리하지 못했습니다. 다시 시도해 주세요.", response.status);
  }
  return data;
}
