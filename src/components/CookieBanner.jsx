'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Cookie, ChevronDown, ChevronUp } from 'lucide-react';
import { hasCookieConsent, saveCookieConsent } from '../lib/cookies';
import './cookieBanner.css';

const COOKIES = [
  ['flikslingo_lang', '365 days', 'Remembers your learning language'],
  ['flikslingo_remember_me', '30 days', 'Keeps you signed in on this device when checked'],
  ['flikslingo_saved_email', '30 days', 'Pre-fills your email on the login screen'],
  ['flikslingo_theme', '365 days', 'Remembers your Light, Dark or System theme'],
  ['flikslingo_cookie_consent', '365 days', 'Remembers that you accepted this notice'],
];

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    // Only show if the user hasn't already given consent via persistent cookie
    try {
      if (!hasCookieConsent()) {
        const timer = setTimeout(() => setVisible(true), 1200);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, []);

  const handleAccept = () => {
    saveCookieConsent(true);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside className="cookie-bar" aria-label="Cookie notice">
      <div className="cookie-bar-main">
        <Cookie size={20} className="cookie-bar-icon" aria-hidden="true" />
        <p className="cookie-bar-text">
          We use cookies to remember your language, theme and sign-in.{' '}
          <Link href="/privacy">Privacy policy</Link>
        </p>
        <div className="cookie-bar-actions">
          <button
            type="button"
            className="cookie-bar-details-btn"
            onClick={() => setShowDetails(!showDetails)}
            aria-expanded={showDetails}
          >
            Details {showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button
            type="button"
            className="cookie-bar-accept"
            onClick={handleAccept}
            id="cookie-consent-accept-btn"
          >
            OK
          </button>
        </div>
      </div>

      {showDetails && (
        <table className="cookie-bar-table">
          <thead>
            <tr>
              <th>Cookie</th>
              <th>Kept for</th>
              <th>Purpose</th>
            </tr>
          </thead>
          <tbody>
            {COOKIES.map(([name, duration, purpose]) => (
              <tr key={name}>
                <td><code>{name}</code></td>
                <td>{duration}</td>
                <td>{purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </aside>
  );
}
