'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleAuthProvider, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth';
import { api, fbAuth } from '@/lib/firebase/client';
import { useAuth } from '@/components/admin/AuthProvider';

export default function Login() {
  const router = useRouter(), { user, role, ready, refresh } = useAuth();
  const [setup, setSetup] = useState<{ needsSetup: boolean; keyConfigured?: boolean; error?: string } | null>(null);
  const [f, setF] = useState({ name: '', email: '', password: '', key: '' }), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [info, setInfo] = useState('');
  useEffect(() => { fetch('/api/setup').then((r) => r.json()).then(setSetup).catch(() => setSetup({ needsSetup: false })); }, []);
  useEffect(() => { if (ready && user && role) router.replace('/admin'); }, [ready, user, role, router]);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const run = async (fn: () => Promise<void>) => { setBusy(true); setErr(''); try { await fn(); } catch (e: any) { setErr(String(e.message || e).replace('Firebase: ', '').replace(/\(auth\/[^)]+\)\.?/, '').trim() || 'Something went wrong.'); } setBusy(false); };
  const claim = async () => { await api('/api/setup', { setupKey: f.key }); await refresh(); router.replace('/admin'); };
  const submit = (e: React.FormEvent) => { e.preventDefault(); run(async () => {
    if (setup?.needsSetup) {
      try { const c = await createUserWithEmailAndPassword(fbAuth(), f.email, f.password); if (f.name) await updateProfile(c.user, { displayName: f.name }); }
      catch (x: any) { if (x.code === 'auth/email-already-in-use') await signInWithEmailAndPassword(fbAuth(), f.email, f.password); else throw x; }
      await claim();
    } else await signInWithEmailAndPassword(fbAuth(), f.email, f.password);
  }); };
  const google = () => run(async () => { await signInWithPopup(fbAuth(), new GoogleAuthProvider()); if (setup?.needsSetup) await claim(); });
  const reset = () => run(async () => { if (!f.email) throw new Error('Enter your email first.'); await sendPasswordResetEmail(fbAuth(), f.email); setInfo('Password reset email sent.'); });
  return (
    <div className="a-center">
      <form className="a-card narrow" onSubmit={submit}>
        <p className="a-mark" aria-hidden="true">∑</p>
        <h1>{setup?.needsSetup ? 'Set up your publication' : 'Sign in'}</h1>
        <p className="a-help">{setup?.needsSetup ? 'Create the first administrator account. You will need the SETUP_KEY secret from your server configuration.' : 'The Fools’ Diary near the Apocalypse — dashboard'}</p>
        {setup?.error ? <p className="a-err">{setup.error}</p> : null}
        {setup?.needsSetup ? <label className="a-field"><span>Your name</span><input value={f.name} onChange={set('name')} autoComplete="name" /></label> : null}
        <label className="a-field"><span>Email</span><input type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label className="a-field"><span>Password</span><input type="password" required minLength={8} value={f.password} onChange={set('password')} autoComplete={setup?.needsSetup ? 'new-password' : 'current-password'} /></label>
        {setup?.needsSetup ? <label className="a-field"><span>Setup key</span><input type="password" required value={f.key} onChange={set('key')} autoComplete="off" />{setup.keyConfigured === false ? <small className="a-err">SETUP_KEY is not configured on the server, so setup will be refused.</small> : null}</label> : null}
        {err ? <p className="a-err" role="alert">{err}</p> : null}{info ? <p className="a-ok" role="status">{info}</p> : null}
        <button className="a-btn primary block" disabled={busy}>{busy ? 'Working…' : setup?.needsSetup ? 'Create administrator' : 'Sign in'}</button>
        <button type="button" className="a-btn block" onClick={google} disabled={busy}>Continue with Google</button>
        {!setup?.needsSetup ? <button type="button" className="a-link" onClick={reset}>Forgot your password?</button> : null}
        {ready && user && !role ? <p className="a-err">Signed in as {user.email}, but this account has no role yet. Ask an administrator.</p> : null}
      </form>
    </div>
  );
}
