import type { User } from '../types/domain';

interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: User;
}

interface ErrorPayload {
  error?: { message?: string };
}

let accessToken: string | null = null;
let refreshPromise: Promise<AuthResponse> | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function configureSessionExpiredHandler(handler: () => void): () => void {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) sessionExpiredHandler = null;
  };
}

export function clearAccessToken(): void {
  accessToken = null;
}

export function getAccessToken(): string | null {
  return accessToken;
}

async function parseError(response: Response): Promise<string> {
  try {
    const payload = await response.json() as ErrorPayload;
    return payload.error?.message ?? `Request failed with HTTP ${response.status}.`;
  } catch {
    return `Request failed with HTTP ${response.status}.`;
  }
}

async function requestAuth(path: string, init?: RequestInit): Promise<AuthResponse> {
  const response = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) throw new Error(await parseError(response));
  const payload = await response.json() as AuthResponse;
  accessToken = payload.accessToken;
  return payload;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  return requestAuth('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function refreshSession(): Promise<AuthResponse> {
  if (!refreshPromise) {
    refreshPromise = requestAuth('/api/auth/refresh', { method: 'POST' })
      .finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

export async function restoreSession(): Promise<AuthResponse | null> {
  try {
    return await refreshSession();
  } catch {
    clearAccessToken();
    return null;
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  } finally {
    clearAccessToken();
  }
}

export async function authenticatedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const execute = () => fetch(input, {
    ...init,
    credentials: 'include',
    headers: {
      ...init?.headers,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  });

  let response = await execute();
  if (response.status !== 401) return response;

  try {
    await refreshSession();
    response = await execute();
    return response;
  } catch {
    clearAccessToken();
    sessionExpiredHandler?.();
    return response;
  }
}
