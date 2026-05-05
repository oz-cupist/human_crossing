const API_BASE = import.meta.env.VITE_API_URL || "";

export const TOKEN_STORAGE_KEY = "human_crossing_access_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
  else localStorage.removeItem(TOKEN_STORAGE_KEY);
}

const tokenChangeListeners = new Set<(token: string | null) => void>();

export function onTokenChange(listener: (token: string | null) => void) {
  tokenChangeListeners.add(listener);
  return () => tokenChangeListeners.delete(listener);
}

function notifyTokenChange(token: string | null) {
  tokenChangeListeners.forEach((l) => l(token));
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    setStoredToken(null);
    notifyTokenChange(null);
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "서버 에러가 발생했습니다.");
  }
  return response.json();
}

type FetchOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
};

export async function apiFetch<T>(
  path: string,
  opts: FetchOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (opts.auth) {
    const token = getStoredToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  const response = await fetch(`${API_BASE}${path}`, {
    method: opts.method || "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  return handleResponse<T>(response);
}
