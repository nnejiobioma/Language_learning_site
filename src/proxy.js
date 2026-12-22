import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, adminCheckDisabled, readSession } from './lib/adminAuth';

// Keeps the content editor (/admin and its files) behind the admin sign-in.
// The editor's API (/api/decap) checks the same session itself.
export async function proxy(request) {
  const { pathname } = request.nextUrl;
  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) return NextResponse.next();
  if (adminCheckDisabled()) return NextResponse.next();

  const email = await readSession(request.cookies.get(ADMIN_COOKIE)?.value);
  if (email) return NextResponse.next();

  const login = new URL('/admin/login', request.url);
  login.searchParams.set('next', '/admin');
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/config.yml']
};
