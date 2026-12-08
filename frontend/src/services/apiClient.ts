import { ApiError } from '../types/api';

const BASE_URL = import.meta.env.VITE_API_BASE_URL as string | undefined;

export function isLiveApiConfigured(): boolean {
  return Boolean(BASE_URL && BASE_URL.trim().length > 0);
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!isLiveApiConfigured()) {
    throw {
      code: 'MOCK_MODE_ACTIVE',
      message: 'VITE_API_BASE_URL is not configured; using isolated DEMO adapter.',
    } satisfies ApiError;
  }

  const response = await fetch(`${BASE_URL!.replace(/\/$/, '')}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    throw {
      code: 'API_HTTP_ERROR',
      status: response.status,
      message: `API request failed (${response.status})`,
    } satisfies ApiError;
  }

  return (await response.json()) as T;
}
