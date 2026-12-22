'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  auth, isFirebaseConfigured, onAuthStateChanged, signInWithPopup, GoogleAuthProvider,
  signInWithEmailAndPassword, fbSignOut
} from '../../../lib/firebase';
import './adminLogin.css';

// Only same-site paths, so the link can't send people elsewhere.
const safeNext = (n) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/admin');

function AdminLogin() {
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const [current, setCurrent] = useState(null); // Firebase user already signed in to the site
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, (u) => setCurrent(u || null));
  }, []);

  // Send the Firebase ID token to the server, which sets the editor session.
  const openEditor = async (user) => {
    setError('');
    setBusy(true);
    try {
      const idToken = await user.getIdToken(true);
      const res = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Sign-in failed.');
      window.location.assign(next);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const withGoogle = async () => {
    setError('');
    try {
      const cred = await signInWithPopup(auth, new GoogleAuthProvider());
      await openEditor(cred.user);
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') setError(err.message || 'Google sign-in failed.');
    }
  };

  const withEmail = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await openEditor(cred.user);
    } catch (err) {
      setError(err?.code === 'auth/invalid-credential' ? 'Wrong email or password.' : (err.message || 'Sign-in failed.'));
    }
  };

  const switchAccount = async () => {
    await fbSignOut(auth).catch(() => {});
    setCurrent(null);
    setError('');
  };

  return (
    <main className="admin-login">
      <div className="admin-login-card">
        <div className="admin-login-badge">🔒 Content editor</div>
        <h1>Sign in to edit FliksLingo</h1>
        <p className="admin-login-lead">Only approved editors can open the content studio.</p>

        {params.get('signedOut') && <p className="admin-login-note">You have signed out of the editor.</p>}

        {!isFirebaseConfigured ? (
          <p className="admin-login-error">Sign-in isn&apos;t available because Firebase isn&apos;t configured.</p>
        ) : (
          <>
            {current && (
              <button type="button" className="admin-login-primary" disabled={busy} onClick={() => openEditor(current)}>
                {busy ? 'Checking…' : `Continue as ${current.email}`}
              </button>
            )}

            <button type="button" className={current ? 'admin-login-secondary' : 'admin-login-primary'} disabled={busy} onClick={withGoogle}>
              <span aria-hidden="true">G</span> Sign in with Google
            </button>

            <div className="admin-login-or"><span>or with email</span></div>

            <form onSubmit={withEmail} className="admin-login-form">
              <label>
                Email
                <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label>
                Password
                <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <button type="submit" className="admin-login-secondary" disabled={busy}>Sign in</button>
            </form>

            {error && (
              <div className="admin-login-error" role="alert">
                {error}
                {current && <button type="button" className="admin-login-link" onClick={switchAccount}>Use a different account</button>}
              </div>
            )}
          </>
        )}

        <a className="admin-login-back" href="/">← Back to the site</a>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <AdminLogin />
    </Suspense>
  );
}
