const base = (import.meta.env?.VITE_API_URL || 'https://item-management-backend.vercel.app/api').replace(/\/$/, '');
const tokenKey = 'home-inventory-session';
export type Tokens = { accessToken: string; refreshToken: string };
let generation = 0;
let refreshing: Promise<string> | null = null;
function session(): Tokens | null {
  try { return JSON.parse(sessionStorage.getItem(tokenKey) || 'null'); } catch { return null; }
}
export const getToken = () => session()?.accessToken;
export const hasSession = () => Boolean(session()?.refreshToken);
export function setTokens(tokens: Tokens | null) {
  generation++;
  if (tokens) sessionStorage.setItem(tokenKey, JSON.stringify({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }));
  else sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem('home-inventory-token');
}
function expire() {
  if (!session()) return;
  setTokens(null);
  window.dispatchEvent(new Event('session-expired'));
}
async function message(res: Response) {
  const data = await res.json().catch(() => ({ message: 'Unable to reach the server.' }));
  return data.message || 'The request failed.';
}
async function refreshAccessToken(): Promise<string> {
  if (refreshing) return refreshing;
  const snapshot = generation;
  const refreshToken = session()?.refreshToken;
  if (!refreshToken) { expire(); throw new Error('Please sign in again.'); }
  refreshing = (async () => {
    const response = await fetch(base + '/auth/refresh', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken })
    });
    if (snapshot !== generation) throw new Error('Session changed while refreshing.');
    if (!response.ok) {
      if (response.status === 401) expire();
      throw new Error(await message(response));
    }
    const tokens: Tokens = await response.json();
    if (snapshot !== generation) throw new Error('Session changed while refreshing.');
    // Refreshing preserves this session generation; explicit login/logout changes it.
    sessionStorage.setItem(tokenKey, JSON.stringify({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }));
    return tokens.accessToken;
  })();
  try { return await refreshing; } finally { refreshing = null; }
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const snapshot = generation;
  const token = getToken();
  const send = (accessToken?: string) => fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  let res = await send(token);
  const protectedRequest = !['/auth/login', '/auth/register', '/auth/refresh'].includes(path);
  if (res.status === 401 && protectedRequest) {
    if (snapshot !== generation) throw new Error('Session changed during the request.');
    // A concurrent request may already have refreshed this access token.
    const nextToken = getToken() && getToken() !== token ? getToken()! : await refreshAccessToken();
    if (snapshot !== generation) throw new Error('Session changed during the request.');
    res = await send(nextToken);
  }
  if (!res.ok) {
    if (res.status === 401 && protectedRequest && snapshot === generation) expire();
    throw new Error(await message(res));
  }
  return res.status === 204 ? undefined as T : res.json();
}
