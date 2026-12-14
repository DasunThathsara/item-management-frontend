import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { createClient, type Session, type User } from './client';

const key = 'home-inventory-session';
let onExpired = () => {};
export const apiUrl = process.env.EXPO_PUBLIC_API_URL || '';
export const client = createClient(apiUrl, {
  async read() { const stored = await SecureStore.getItemAsync(key); return stored ? JSON.parse(stored) as Session : null; },
  async write(session) {
    if (session) await SecureStore.setItemAsync(key, JSON.stringify(session));
    else await SecureStore.deleteItemAsync(key);
  }
}, () => onExpired());
const Context = createContext<{
  user: User | null; loading: boolean; error: string;
  restore: () => Promise<void>; signIn: (email: string, password: string, register: boolean) => Promise<void>; signOut: () => Promise<void>;
} | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const restore = useCallback(async () => {
    setLoading(true); setError('');
    try {
      if (await client.restore()) {
        const data = await client.api<{ user: User }>('/auth/me'); setUser(data.user);
      }
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    onExpired = () => setUser(null);
    void Promise.resolve().then(() => { if (active) return restore(); });
    return () => { active = false; onExpired = () => {}; };
  }, [restore]);
  return <Context.Provider value={{ user, loading, error, restore,
    async signIn(email, password, register) { setUser(await client.signIn(email, password, register)); setError(''); },
    async signOut() { await client.signOut(); setUser(null); }
  }}>{children}</Context.Provider>;
}
export function useSession() { const context = useContext(Context); if (!context) throw new Error('SessionProvider missing'); return context; }
