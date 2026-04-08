const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function networkHelp(): string {
  return `Cannot reach API (${BASE}). Check: (1) backend running — cd backend && npm run dev, test GET http://localhost:4000/health (2) frontend/.env.local has NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1 (3) open the site with the same host you listed in backend CORS_ORIGIN (use http://localhost:3000 or http://127.0.0.1:3000 consistently).`;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { accessToken?: string | null; tenantId?: number | null }
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string>),
  };
  if (init?.accessToken) headers.Authorization = `Bearer ${init.accessToken}`;
  if (init?.tenantId != null) headers['X-Tenant-Id'] = String(init.tenantId);

  const url = `${BASE}${path}`;
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      credentials: init?.credentials ?? 'include',
      headers,
    });
  } catch (e) {
    if (e instanceof TypeError) {
      throw new ApiError(networkHelp(), 0, 'NETWORK_ERROR');
    }
    throw e;
  }

  const text = await res.text();
  let json: { success: boolean; data?: T; error?: { message?: string; code?: string } };
  try {
    json = text ? (JSON.parse(text) as typeof json) : { success: false };
  } catch {
    throw new ApiError(
      res.ok ? 'Invalid JSON from API' : `API error (${res.status})`,
      res.status,
      'BAD_RESPONSE'
    );
  }

  if (!res.ok || !json.success) {
    throw new ApiError(json.error?.message ?? 'Request failed', res.status, json.error?.code);
  }
  return json.data as T;
}

export function getApiBase() {
  return BASE;
}

/** WebSocket base matching `NEXT_PUBLIC_API_URL` (http→ws, https→wss). */
export function getApiWsBase() {
  const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
  if (base.startsWith('https://')) return base.replace(/^https:\/\//, 'wss://');
  return base.replace(/^http:\/\//, 'ws://');
}
