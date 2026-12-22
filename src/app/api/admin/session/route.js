import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE, SESSION_HOURS, createSession, getAdmin, isAdminEmail, isSameOrigin,
  sessionCookieOptions, verifyFirebaseIdToken
} from '../../../../lib/adminAuth';

export const dynamic = 'force-dynamic';

// Who holds the editor session (used by the in-app editors).
export async function GET(request) {
  const email = await getAdmin(request);
  return email
    ? NextResponse.json({ admin: true, email })
    : NextResponse.json({ admin: false }, { status: 401 });
}

// Exchange a Firebase ID token for an editor session.
export async function POST(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Cross-site request refused.' }, { status: 403 });
  }
  let idToken;
  try {
    ({ idToken } = await request.json());
  } catch {
    return NextResponse.json({ error: 'Missing sign-in token.' }, { status: 400 });
  }

  const user = await verifyFirebaseIdToken(idToken, request.headers.get('origin') || request.nextUrl.origin);
  if (!user) {
    return NextResponse.json({ error: 'Your sign-in could not be confirmed. Please sign in again.' }, { status: 401 });
  }
  if (!user.emailVerified) {
    return NextResponse.json({ error: 'This email address has not been verified yet. Sign in with Google, or verify the address first.' }, { status: 403 });
  }
  if (!isAdminEmail(user.email)) {
    return NextResponse.json({ error: `${user.email} is not an editor for this site.` }, { status: 403 });
  }

  let token;
  try {
    token = await createSession(user.email);
  } catch (err) {
    console.error('[admin session]', err.message);
    return NextResponse.json({ error: 'The editor sign-in is not configured on the server.' }, { status: 500 });
  }
  const res = NextResponse.json({ admin: true, email: user.email });
  res.cookies.set(ADMIN_COOKIE, token, sessionCookieOptions(SESSION_HOURS * 3600));
  return res;
}

// Sign out of the editor.
export async function DELETE() {
  const res = NextResponse.json({ admin: false });
  res.cookies.set(ADMIN_COOKIE, '', sessionCookieOptions(0));
  return res;
}
