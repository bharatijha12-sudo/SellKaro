import { ApiError } from '../types/api';

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/$/, '');

const TOKEN_STORAGE_KEY = 'sellkaro_auth_token';

export function isLiveApiConfigured(): boolean {
  if (import.meta.env.MODE === 'test') return false;
  return Boolean(API_BASE_URL && API_BASE_URL.trim().length > 0);
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage failures in restricted contexts
  }
}

export function resolveAssetUrl(url: string): string {
  if (!url) return '/images/phone-studio.jpg';
  if (url.startsWith('/uploads/') && API_BASE_URL) {
    return `${API_BASE_URL}${url}`;
  }
  return url;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!isLiveApiConfigured()) {
    throw {
      code: 'MOCK_MODE_ACTIVE',
      message: 'Live API disabled; using DEMO adapter.',
    } satisfies ApiError;
  }

  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) ?? {}),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw {
      code: payload?.error?.code || 'API_HTTP_ERROR',
      status: response.status,
      message: payload?.message || `API request failed (${response.status})`,
    } satisfies ApiError;
  }

  if (payload && typeof payload === 'object' && 'success' in payload && 'data' in payload) {
    return payload.data as T;
  }
  return payload as T;
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  if (!isLiveApiConfigured()) {
    throw {
      code: 'MOCK_MODE_ACTIVE',
      message: 'Live API disabled; using DEMO upload adapter.',
    } satisfies ApiError;
  }

  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw {
      code: payload?.error?.code || 'API_HTTP_ERROR',
      status: response.status,
      message: payload?.message || `Upload failed (${response.status})`,
    } satisfies ApiError;
  }

  return (payload?.data ?? payload) as T;
}
