export type User = { id: string; email: string };
export type Session = { accessToken: string; refreshToken: string; user: User };
type Store = { read: () => Promise<Session | null>; write: (session: Session | null) => Promise<void> };

export function createClient(base: string, store: Store, expired: () => void) {
  let session: Session | null = null;
  let version = 0;
  let refreshing: Promise<string> | null = null;
  // Serialize secure storage updates so a slow refresh write cannot undo logout.
  let writes: Promise<void> = Promise.resolve();
  const persist = (value: Session | null) => {
    const operation = writes.catch(() => {}).then(() => store.write(value));
    writes = operation;
    return operation;
  };
  async function clear() {
    version++; session = null;
    try { await persist(null); } finally { expired(); }
  }
  async function refresh() {
    if (refreshing) return refreshing;
    const snapshot = version;
    const refreshToken = session?.refreshToken;
    if (!refreshToken) { await clear(); throw new Error('Please sign in again.'); }
    refreshing = (async () => {
      const res = await request('/auth/refresh', 'POST', { refreshToken });
      if (snapshot !== version) throw new Error('Session changed.');
      if (!res.ok) {
        if (res.status === 401) await clear();
        throw new Error(await errorMessage(res));
      }
      const next: Session = await res.json();
      if (snapshot !== version) throw new Error('Session changed.');
      session = next;
      await persist(next);
      if (snapshot !== version) throw new Error('Session changed.');
      return next.accessToken;
    })();
    try { return await refreshing; } finally { refreshing = null; }
  }
  async function request(path: string, method: string, body?: unknown, token?: string) {
    if (!/^https?:\/\//.test(base)) throw new Error('Configure EXPO_PUBLIC_API_URL in mobile/.env with your backend URL including /api.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      return await fetch(base.replace(/\/$/, '') + path, {
        method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined, signal: controller.signal
      });
    } catch { throw new Error('Cannot reach the server. Check your connection and the API URL.'); }
    finally { clearTimeout(timer); }
  }
  async function errorMessage(res: Response) {
    const data = await res.json().catch(() => ({}));
    return data.message || 'Something went wrong. Please try again.';
  }
  async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const snapshot = version;
    const token = session?.accessToken;
    const protectedRequest = !['/auth/login', '/auth/register', '/auth/refresh'].includes(path);
    let response = await request(path, method, body, token);
    if (response.status === 401 && protectedRequest) {
      if (snapshot !== version) throw new Error('Session changed.');
      const next = session?.accessToken && session.accessToken !== token ? session.accessToken : await refresh();
      if (snapshot !== version) throw new Error('Session changed.');
      response = await request(path, method, body, next);
    }
    if (!response.ok) {
      if (response.status === 401 && protectedRequest && snapshot === version) await clear();
      throw new Error(await errorMessage(response));
    }
    return response.status === 204 ? undefined as T : response.json();
  }
  return {
    api,
    async restore() { session = await store.read(); return session; },
    async signIn(email: string, password: string, register: boolean) {
      const next = await api<Session>(register ? '/auth/register' : '/auth/login', 'POST', { email, password });
      version++; session = next; await persist(next); return next.user;
    },
    async signOut() { await api('/auth/logout', 'POST'); await clear(); }
  };
}
