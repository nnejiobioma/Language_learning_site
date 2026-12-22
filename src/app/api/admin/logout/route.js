import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, sessionCookieOptions } from '../../../../lib/adminAuth';

// "Sign out" link in the editor's top bar.
export async function GET(request) {
  const res = NextResponse.redirect(new URL('/admin/login?signedOut=1', request.url));
  res.cookies.set(ADMIN_COOKIE, '', sessionCookieOptions(0));
  return res;
}
