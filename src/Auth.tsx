import { useEffect, useState, type ReactNode } from 'react';
import { LockKeyhole, Package, LogOut } from 'lucide-react';
import { api, hasSession, setTokens } from './api';
import './auth.css';
import './registration.css';

type User = { id: string; email: string };
export function Auth({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [registering, setRegistering] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const expired = () => { setUser(null); setPassword(''); setError('Your session ended. Please sign in again.'); };
    window.addEventListener('session-expired', expired);
    if (hasSession()) {
      api<{ user: User }>('/auth/me').then(data => { if (active) setUser(data.user); })
        .catch(e => { if (active) setError(e.message); })
        .finally(() => { if (active) setChecking(false); });
    } else setChecking(false);
    return () => { active = false; window.removeEventListener('session-expired', expired); };
  }, []);
  async function signIn(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      if (registering && password !== confirmation) throw new Error('Passwords do not match.');
      const data = await api<{ accessToken: string; refreshToken: string; user: User }>(registering ? '/auth/register' : '/auth/login', 'POST', { email, password });
      setTokens(data); setUser(data.user); setPassword('');
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true); setError('');
    try { await api('/auth/logout', 'POST'); setTokens(null); setUser(null); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  if (checking) return <div className="auth-shell"><p role="status">Checking your session...</p></div>;
  if (!user) return <div className="auth-shell"><section className="auth-card">
    <div className="auth-logo"><Package size={27} /></div><div className="eyebrow">HOME INVENTORY</div>
    <h1>{registering ? 'Make yourself at home.' : 'Welcome home.'}</h1><p>{registering ? 'Create an account for your own home inventory.' : 'Sign in to manage your household items.'}</p>
    <form onSubmit={signIn}>
      {error && <div className="alert" role="alert">{error}</div>}
      <fieldset disabled={busy} className="home-fields">
        <label>Email address<input autoFocus required type="email" autoComplete="username" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <label>Password<input required type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 12 : 1} maxLength={256} value={password} onChange={e => setPassword(e.target.value)} /></label>
        {registering && <><p className="auth-help">Use at least 12 characters.</p><label>Confirm password<input required type="password" autoComplete="new-password" minLength={12} maxLength={256} value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label></>}
        <button className="primary" disabled={busy} type="submit"><LockKeyhole size={17} />{busy ? registering ? 'Creating account...' : 'Signing in...' : registering ? 'Create account' : 'Sign in'}</button>
      </fieldset>
    </form><p className="auth-help">{registering ? 'Already have an account?' : 'New here?'} <button type="button" className="auth-switch" disabled={busy} onClick={() => { setRegistering(!registering); setError(''); setPassword(''); setConfirmation(''); }}>{registering ? 'Sign in' : 'Create an account'}</button></p>
  </section></div>;
  return <>{children}<div className="auth-account"><span title={user.email}>{user.email}</span><button className="secondary" disabled={busy} onClick={() => void signOut()}><LogOut size={14} />{busy ? 'Signing out...' : 'Sign out'}</button>{error && <div role="alert" className="auth-error">{error}</div>}</div></>;
}
