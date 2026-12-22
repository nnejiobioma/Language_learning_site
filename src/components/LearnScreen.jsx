'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Header from './Header';
import LessonPath from './LessonPath';
import FlashcardsView from './FlashcardsView';
import CultureVault from './CultureVault';
import CBTExamView from './CBTExamView';
import LeaderboardView from './LeaderboardView';
import QuizModal from './QuizModal';
import HeartModal from './HeartModal';
import SiteFooter from './SiteFooter';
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

      <SiteFooter source="app_footer" />

      <QuizModal />
      <HeartModal />
    </div>
  );
}
