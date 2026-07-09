const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8787';
const authStorageKey = 'footfellas-datasheets-auth';

export type StoredAuth = {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
};

export async function getJson<T>(path: string): Promise<T> {
  return requestJson<T>(path);
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  return requestJson<T>(path, {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: {
      'Content-Type': typeof body === 'string' ? 'text/plain' : 'application/json',
    },
  });
}

export async function putJson<T>(path: string, body: unknown): Promise<T> {
  return requestJson<T>(path, {
    method: 'PUT',
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

export async function deleteJson<T>(path: string): Promise<T> {
  return requestJson<T>(path, {
    method: 'DELETE',
  });
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  const token = getStoredAuth()?.token;

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers });
  const text = await response.text();
  const parsed = text ? tryParseJson(text) : null;

  if (!response.ok) {
    if (response.status === 401) {
      clearStoredAuth();
    }

    const errorMessage = isErrorPayload(parsed) && typeof parsed.error === 'string' ? parsed.error : null;
    throw new Error(errorMessage ?? `API request failed: ${response.status}`);
  }

  return (parsed ?? {}) as T;
}

function tryParseJson(text: string) {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function isErrorPayload(value: unknown): value is { error?: unknown } {
  return typeof value === 'object' && value !== null;
}

export function getStoredAuth() {
  try {
    const value = localStorage.getItem(authStorageKey);
    return value ? (JSON.parse(value) as StoredAuth) : null;
  } catch {
    return null;
  }
}

export function setStoredAuth(auth: StoredAuth) {
  localStorage.setItem(authStorageKey, JSON.stringify(auth));
}

export function clearStoredAuth() {
  localStorage.removeItem(authStorageKey);
}
