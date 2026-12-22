// Server-side admin sign-in for the in-app editors and other admin-only
// endpoints (/api/content, the subscriber list). Used by API route handlers.
//
// How it works:
// 1. When an editor signs in to the site, the app sends their Firebase ID
//    token to POST /api/admin/session (see useCanEditLessons).
// 2. That route asks Google to confirm the token, checks the email is on
//    the admin list, and sets a signed, HttpOnly session cookie.
// 3. Every admin request checks that cookie's signature, expiry and email.
//
// Only Web Crypto is used, so this runs anywhere Next.js runs.

export const ADMIN_COOKIE = 'fl_admin_session';
export const SESSION_HOURS = 8;

// Override with ADMIN_EMAILS="a@x.com,b@y.com" in the environment.
const DEFAULT_ADMIN_EMAILS = ['nneji.obioma@gmail.com', 'nnejieb@gmail.com'];

export function adminEmails() {
  const fromEnv = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_ADMIN_EMAILS;
}

export const isAdminEmail = (email) => Boolean(email) && adminEmails().includes(String(email).toLowerCase());

const firebaseKey = () => process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '';

// Local development without Firebase (demo mode) has no way to sign in, so
// the editor stays open there. Never in production.
export const adminCheckDisabled = () => process.env.NODE_ENV !== 'production' && !firebaseKey();

// The cookie is signed with ADMIN_SESSION_SECRET, or failing that with a key
// derived from GITHUB_TOKEN (already a server-only secret on Vercel).
function secretMaterial() {
  const s = process.env.ADMIN_SESSION_SECRET || process.env.GITHUB_TOKEN || '';
  return s ? `flikslingo-admin-session:${s}` : '';
}

const enc = new TextEncoder();

function b64url(bytes) {
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(str) {
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmac(data) {
  const material = secretMaterial();
  if (!material) return null;
  const key = await crypto.subtle.importKey('raw', enc.encode(material), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

function sameBytes(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function createSession(email) {
  const payload = b64url(enc.encode(JSON.stringify({
    email: String(email).toLowerCase(),
    exp: Date.now() + SESSION_HOURS * 3600 * 1000
  })));
  const sig = await hmac(payload);
  if (!sig) throw new Error('No session secret is configured (set ADMIN_SESSION_SECRET or GITHUB_TOKEN).');
  return `${payload}.${b64url(sig)}`;
}

// Returns the admin's email for a valid session cookie value, otherwise null.
export async function readSession(value) {
  try {
    if (!value || typeof value !== 'string') return null;
    const [payload, sig] = value.split('.');
    if (!payload || !sig) return null;
    const expected = await hmac(payload);
    if (!sameBytes(expected, fromB64url(sig))) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload)));
    if (!data.exp || Date.now() > data.exp) return null;
    return isAdminEmail(data.email) ? data.email : null;
  } catch {
    return null;
  }
}

// For route handlers: the signed-in admin's email, or null.
export async function getAdmin(request) {
  if (adminCheckDisabled()) return 'local-dev';
  return readSession(request.cookies?.get(ADMIN_COOKIE)?.value);
}

// Blocks state-changing requests that come from another site.
export function isSameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get('x-forwarded-host') || request.headers.get('host'));
  } catch {
    return false;
  }
}

// Asks Google to confirm a Firebase ID token. Returns { email, emailVerified } or null.
export async function verifyFirebaseIdToken(idToken, referer) {
  const key = firebaseKey();
  if (!key || !idToken) return null;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(referer ? { Referer: referer } : {}) },
    body: JSON.stringify({ idToken }),
    cache: 'no-store'
  });
  if (!res.ok) return null;
  const user = (await res.json())?.users?.[0];
  if (!user?.email) return null;
  return { email: String(user.email).toLowerCase(), emailVerified: Boolean(user.emailVerified) };
}

export function sessionCookieOptions(maxAgeSeconds) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds
  };
}
