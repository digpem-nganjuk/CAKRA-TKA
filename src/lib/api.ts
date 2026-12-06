const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const SESSION_KEY = "cakra_tka_prod_session_v1";

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  expiresAt?: number;
}

export function getStoredSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    return parsed?.accessToken ? parsed : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: StoredSession | null): void {
  if (!session) {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  const serialized = JSON.stringify(session);
  sessionStorage.setItem(SESSION_KEY, serialized);
  localStorage.setItem(SESSION_KEY, serialized);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function tryRefreshSession(refreshToken: string): Promise<StoredSession | null> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as StoredSession;
    if (data?.accessToken) {
      saveStoredSession(data);
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const session = options.skipAuth ? null : getStoredSession();

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body && typeof options.body === "string") {
    headers.set("Content-Type", "application/json");
  }
  if (session?.accessToken) {
    headers.set("Authorization", `Bearer ${session.accessToken}`);
  }

  let res = await fetch(url, { ...options, headers });

  if (res.status === 401 && !options.skipAuth && session?.refreshToken) {
    const refreshed = await tryRefreshSession(session.refreshToken);
    if (refreshed) {
      headers.set("Authorization", `Bearer ${refreshed.accessToken}`);
      res = await fetch(url, { ...options, headers });
    }
  }

  const json = (await res.json().catch(() => ({}))) as { error?: string } & T;

  if (!res.ok) {
    throw new ApiError(
      json?.error || `Permintaan gagal (HTTP ${res.status}).`,
      res.status
    );
  }

  return json;
}
