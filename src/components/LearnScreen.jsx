'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import Header from './Header';
import LessonPath from './LessonPath';
import FlashcardsView from './FlashcardsView';
import CultureVault from './CultureVault';
import CBTExamView from './CBTExamView';
import LeaderboardView from './LeaderboardView';
import QuizModal from './QuizModal';
import HeartModal from './HeartModal';
import SubscribeButton from './SubscribeButton';
import { useAuth } from '../context/AuthContext';
import { tabFromPath } from '../lib/learnTabs';
import './learnScreen.css';

// The signed-in app shell for /learn and its sections. The active section comes from the URL.
export default function LearnScreen() {
  const router = useRouter();
  const activeTab = tabFromPath(usePathname()) || 'learn';
  const { user, loading } = useAuth();

  // Every learner must have an account: send visitors without one to sign up.
  useEffect(() => {
    if (!loading && !user) {
      router.replace('/signup');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="app-shell" aria-busy="true">
        <p className="auth-gate-message">Loading your lessons…</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Header />

      <main className="main-content-area" id="main-content">
        {activeTab === 'learn' && <LessonPath />}
        {activeTab === 'flashcards' && <FlashcardsView />}
        {activeTab === 'culture' && <CultureVault />}
        {activeTab === 'cbt' && <CBTExamView />}
        {activeTab === 'leaderboard' && <LeaderboardView />}
      </main>

      <footer className="app-main-footer">
        <div className="app-footer-container">
          <p className="app-footer-copy">© {new Date().getFullYear()} FliksLingo · Master 12 World Languages.</p>
          <div className="app-footer-links">
            <SubscribeButton
              source="app_footer"
              label="Weekly Newsletter"
              icon="bell"
              className="app-footer-sub-btn"
              buttonId="learn-footer-subscribe-btn"
            />
            <Link href="/about" className="app-footer-link" id="learn-footer-about-link">
              About Us
            </Link>
            <Link href="/contact" className="app-footer-link" id="learn-footer-contact-link">
              Contact Us
            </Link>
            <Link href="/terms" target="_blank" rel="noopener noreferrer" className="app-footer-link">
              Terms of Use
            </Link>
            <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="app-footer-link">
              Privacy Policy
            </Link>
            <Link href="/profile" className="app-footer-link">
              Profile & Settings
            </Link>
          </div>
        </div>
      </footer>

      <QuizModal />
      <HeartModal />
    </div>
  );
}
