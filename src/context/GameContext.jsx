'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { soundEngine } from '../lib/audio';
import { getSavedLanguage, saveLanguagePreference } from '../lib/cookies';
import { currentWeekId, effectiveStreak, nextStreak, publishLeaderboardEntry } from '../lib/progress';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const { user, profile, saveProfileData: saveToCloud } = useAuth();
  // Game progress saves happen in the background; log failures instead of throwing.
  const saveProfileData = (fields) =>
    saveToCloud(fields).catch((err) => console.warn('Progress save failed:', err));

  const [currentLanguage, setCurrentLanguage] = useState(() => {
    return typeof window !== 'undefined' ? getSavedLanguage('spanish') : 'spanish';
  });
  const [activeLesson, setActiveLesson] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showHeartModal, setShowHeartModal] = useState(false);
  const [combo, setCombo] = useState(0);

  // Sync state from profile
  const hearts = profile?.hearts ?? 5;
  const xp = profile?.xp ?? 0;
  const streak = effectiveStreak(profile?.streak, profile?.lastActive);
  // XP earned since Monday (UTC); a new week starts from zero.
  const weekId = currentWeekId();
  const weeklyXp = profile?.weekId === weekId ? (profile?.weeklyXp || 0) : 0;

  // XP goes to the total and to this week's league; the public leaderboard entry follows.
  const saveProgress = (gain, extra = {}) => {
    const fields = { xp: xp + gain, weeklyXp: weeklyXp + gain, weekId, ...extra };
    saveProfileData(fields);
    publishLeaderboardEntry(user?.uid, { ...profile, streak, ...fields }, currentLanguage);
  };
  const completedLessons = profile?.completedLessons ?? [];

  useEffect(() => {
    // Check URL query parameter first (e.g. /learn?lang=pidgin)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlLang = params.get('lang');
      if (urlLang) {
        const clean = urlLang.toLowerCase().trim();
        if (clean && clean !== currentLanguage) {
          setCurrentLanguage(clean);
          saveLanguagePreference(clean);
          saveProfileData({ currentLanguage: clean });
          return;
        }
      }
    }

    if (profile?.currentLanguage) {
      const saved = typeof window !== 'undefined' ? getSavedLanguage(null) : null;
      if (saved && saved !== profile.currentLanguage) {
        // User explicitly picked a language stored in cookie/localStorage
        setCurrentLanguage(saved);
        saveProfileData({ currentLanguage: saved });
      } else {
        setCurrentLanguage(profile.currentLanguage);
        saveLanguagePreference(profile.currentLanguage);
      }
    }
  }, [profile?.currentLanguage]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
  };

  const switchLanguage = (langId) => {
    setCurrentLanguage(langId);
    saveLanguagePreference(langId); // 365-day persistent cookie
    saveProfileData({ currentLanguage: langId });
  };

  // A lesson with _preview set (the in-app editor's "Try it") plays normally
  // but gives no XP, uses no hearts and isn't recorded as done.
  const startLesson = (lesson) => {
    if (hearts <= 0 && !lesson?._preview) {
      setShowHeartModal(true);
      return;
    }
    setActiveLesson({ ...lesson, _startedAt: Date.now() });
    setCombo(0);
  };

  const closeLesson = () => {
    setActiveLesson(null);
    setCombo(0);
  };

  const onAnswerCorrect = (xpBonus = 10) => {
    const newCombo = combo + 1;
    setCombo(newCombo);

    if (newCombo >= 3) {
      soundEngine.playStreak();
    } else {
      soundEngine.playSuccess();
    }

    const totalGain = xpBonus + (newCombo > 2 ? 5 : 0);
    if (!activeLesson?._preview) saveProgress(totalGain);
    return totalGain;
  };

  const onAnswerWrong = () => {
    setCombo(0);
    soundEngine.playError();
    if (activeLesson?._preview) return hearts;
    const nextHearts = Math.max(0, hearts - 1);
    saveProfileData({ hearts: nextHearts });
    if (nextHearts === 0) {
      setShowHeartModal(true);
    }
    return nextHearts;
  };

  const completeLesson = (lessonId, earnedXp = 20) => {
    // The celebration (fanfare and confetti) is played by the lesson window itself.
    soundEngine.playFanfare();
    if (activeLesson?._preview) return;

    const nextCompleted = completedLessons.includes(lessonId)
      ? completedLessons
      : [...completedLessons, lessonId];

    // The streak counts days with a finished lesson, not lessons.
    const now = new Date();
    const newStreak = nextStreak(profile?.streak, profile?.lastActive, now);
    const nextXp = (xp || 0) + earnedXp;

    saveProgress(earnedXp, {
      streak: newStreak,
      completedLessons: nextCompleted,
      level: Math.floor(nextXp / 100) + 1,
      lastActive: now.toISOString()
    });
  };

  const refillHearts = () => {
    soundEngine.playSuccess();
    saveProfileData({ hearts: 5 });
    setShowHeartModal(false);
  };

  return (
    <GameContext.Provider value={{
      currentLanguage,
      switchLanguage,
      activeLesson,
      startLesson,
      closeLesson,
      soundEnabled,
      toggleSound,
      hearts,
      xp,
      weeklyXp,
      streak,
      combo,
      completedLessons,
      onAnswerCorrect,
      onAnswerWrong,
      completeLesson,
      refillHearts,
      showAuthModal,
      setShowAuthModal,
      showHeartModal,
      setShowHeartModal
    }}>
      {children}
    </GameContext.Provider>
  );
}

export const useGame = () => useContext(GameContext);
