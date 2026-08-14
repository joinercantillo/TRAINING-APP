const ACCESS_KEY = 'fitbody_access';
const REFRESH_KEY = 'fitbody_refresh';
const API_BASE_KEY = 'fitbody_api';

// Base de la API: 1) override en localStorage (útil en la APK), 2) VITE_API_URL en build, 3) mismo origen
function apiBase(): string {
  if (typeof localStorage !== 'undefined') {
    const override = localStorage.getItem(API_BASE_KEY);
    if (override) return override.replace(/\/+$/, '');
  }
  return (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ?? '';
}

export function getApiBase(): string {
  return apiBase();
}

export function setApiBase(url: string) {
  if (url) localStorage.setItem(API_BASE_KEY, url);
  else localStorage.removeItem(API_BASE_KEY);
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, message: string, code = 'ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getTokens(): { access: string | null; refresh: string | null } {
  return { access: localStorage.getItem(ACCESS_KEY), refresh: localStorage.getItem(REFRESH_KEY) };
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
}

let refreshing: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const { refresh } = getTokens();
  if (!refresh) return false;
  try {
    const res = await fetch(`${apiBase()}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    });
    if (!res.ok) return false;
    const json = await res.json();
    setTokens(json.data.accessToken, json.data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { access, refresh } = getTokens();
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (!options.skipAuth && access) headers['Authorization'] = `Bearer ${access}`;

  const doFetch = async (token?: string | null) => {
    const h = { ...headers };
    if (token) h['Authorization'] = `Bearer ${token}`;
    return fetch(`${apiBase()}/api${path}`, {
      method: options.method ?? 'GET',
      headers: h,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  };

  let res = await doFetch(access);

  if (res.status === 401 && refresh && !options.skipAuth) {
    if (!refreshing) refreshing = doRefresh().finally(() => (refreshing = null));
    const ok = await refreshing;
    if (ok) {
      const newAccess = getTokens().access;
      res = await doFetch(newAccess);
    }
  }

  const contentType = res.headers.get('content-type') ?? '';
  const json = contentType.includes('application/json') ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const err = json?.error;
    throw new ApiError(res.status, err?.message ?? 'Error inesperado', err?.code ?? 'ERROR', err?.details);
  }
  return json?.data as T;
}
