// Relative /api paths go through the Vite dev proxy, so port 8000 never needs to be public.
export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

async function responseError(response: Response): Promise<Error> {
  try {
    const body = await response.json() as { error?: unknown; message?: unknown };
    const detail = body.error ?? body.message;
    if (typeof detail === 'string' && detail.trim()) return new Error(detail);
  } catch {
    // Fall back to the HTTP status when the response has no JSON error body.
  }
  return new Error(`Request failed with ${response.status}`);
}

export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`);
  if (!response.ok) throw await responseError(response);
  return response.json() as Promise<T>;
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await responseError(response);
  return response.json() as Promise<T>;
}
