const BASE = import.meta.env.VITE_API_URL ?? '';

export async function api<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = localStorage.getItem('pulse_token');
  const res = await fetch(BASE + path, {
    method: opts.method ?? 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && token) { localStorage.removeItem('pulse_token'); location.reload(); }
    throw new Error(data.error ?? 'Something went wrong.');
  }
  return data as T;
}
