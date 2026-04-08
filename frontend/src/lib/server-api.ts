const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export async function serverFetch<T>(path: string, revalidateSeconds = 30): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { next: { revalidate: revalidateSeconds } });
  const text = await res.text();
  let json: { success: boolean; data?: T; error?: { message?: string } };
  try {
    json = JSON.parse(text) as typeof json;
  } catch {
    throw new Error(
      !res.ok
        ? `API error ${res.status} (non-JSON body). Check NEXT_PUBLIC_API_URL and that the backend is running.`
        : 'API returned invalid JSON'
    );
  }
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message ?? 'Failed to load');
  }
  if (json.data === undefined || json.data === null) {
    throw new Error('Empty API response');
  }
  return json.data as T;
}
