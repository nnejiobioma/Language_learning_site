'use client';

import Link from 'next/link';
import SubscribeButton from './SubscribeButton';
import { useAuth } from '../context/AuthContext';
import './siteFooter.css';

// One footer for every page.
export default function SiteFooter({ source = 'site_footer' }) {
  const { user } = useAuth();

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p className="site-footer-copy">© {new Date().getFullYear()} FliksLingo · Master 12 world languages</p>
        <nav className="site-footer-links" aria-label="Footer">
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          {user && <Link href="/profile">Profile &amp; settings</Link>}
          <SubscribeButton
            source={source}
            label="Newsletter"
            icon="bell"
            className="site-footer-sub-btn"
            buttonId={`${source}-subscribe-btn`}
          />
        </nav>
      </div>
    </footer>
  );
}
