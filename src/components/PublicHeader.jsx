'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ThemeSwitcher from './ThemeSwitcher';
import { useAuth } from '../context/AuthContext';
import './publicPage.css';

const NAV = [
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

// Header for the public information pages (About, Contact, Terms, Privacy).
export default function PublicHeader() {
  const pathname = usePathname();
  const { user, loading } = useAuth();

  return (
    <header className="pp-header">
      <div className="pp-container pp-header-inner">
        <Link href="/" className="pp-brand" aria-label="FliksLingo home">
          <img src="/images/mascot.jpg" alt="" className="pp-brand-img" />
          <span>FliksLingo</span>
        </Link>

        <nav className="pp-nav" aria-label="Site">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`pp-nav-link ${pathname === item.href ? 'is-active' : ''}`}
              aria-current={pathname === item.href ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="pp-actions">
          <ThemeSwitcher />
          {!loading && user ? (
            <Link href="/learn" className="pp-btn pp-btn-primary" id="public-header-learn">
              Go to lessons
            </Link>
          ) : (
            <>
              <Link href="/login" className="pp-btn pp-btn-ghost" id="public-header-login">Log in</Link>
              <Link href="/signup" className="pp-btn pp-btn-primary" id="public-header-signup">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
