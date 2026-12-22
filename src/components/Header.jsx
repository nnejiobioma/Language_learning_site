'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';
import { useCanEditLessons } from '../lib/lessonEditing';
import { useTheme } from '../context/ThemeContext';
import Avatar from './Avatar';
import { LANGUAGES } from '../data/languages';
import { LEARN_TABS, learnPath, tabFromPath } from '../lib/learnTabs';
import {
  Flame,
  Heart,
  Sparkles,
  Volume2,
  VolumeX,
  User,
  BookOpen,
  Layers,
  Crown,
  Globe2,
  GraduationCap,
  ChevronDown,
  Mail,
  Info,
  LogOut,
  Sun,
  Moon,
  Laptop,
  HelpCircle
} from 'lucide-react';
import './appHeader.css';

const TAB_ICONS = {
  learn: BookOpen,
  flashcards: Layers,
  culture: Globe2,
  cbt: GraduationCap,
  leaderboard: Crown,
};

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'Auto', Icon: Laptop },
];

export default function Header() {
  const {
    currentLanguage,
    switchLanguage,
    hearts,
    xp,
    streak,
    soundEnabled,
    toggleSound,
    setShowHeartModal,
  } = useGame();

  const router = useRouter();
  const pathname = usePathname() || '';
  // Highlight a tab only on /learn pages (not on /profile)
  const activeTab = tabFromPath(pathname) || (pathname.startsWith('/learn') ? 'learn' : null);
  const { user, profile, isFirebaseConfigured, logout } = useAuth();
  const canEdit = useCanEditLessons();
  const { themePreference, setThemePreference } = useTheme();
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const langRef = useRef(null);
  const menuRef = useRef(null);

  // Close the language / account menus on outside tap or Escape
  useEffect(() => {
    if (!langOpen && !menuOpen) return;

    function handlePointerDown(e) {
      if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setLangOpen(false);
        setMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [langOpen, menuOpen]);

  const activeLang = LANGUAGES[currentLanguage] || LANGUAGES.pidgin;
  const displayName = profile?.displayName || user?.displayName || 'Learner';

  const go = (path) => {
    setMenuOpen(false);
    router.push(path);
  };

  return (
    <header className="ah">
      <div className="ah-inner">
        <Link href="/learn" className="ah-brand" aria-label="FliksLingo — go to your curriculum">
          <img src="/images/mascot.jpg" alt="" className="ah-brand-img" />
          <span className="ah-brand-name">FliksLingo</span>
        </Link>

        {/* Language picker */}
        <div className="ah-menu-anchor" ref={langRef}>
          <button
            type="button"
            className="ah-lang-btn"
            onClick={() => {
              setLangOpen(!langOpen);
              setMenuOpen(false);
            }}
            aria-label={`Learning ${activeLang.name}. Change language`}
            aria-expanded={langOpen}
            id="lang-select-button"
          >
            <span className="ah-lang-flag">{activeLang.flag}</span>
            <span className="ah-lang-name">{activeLang.name}</span>
            <ChevronDown size={14} className={`ah-chevron ${langOpen ? 'is-open' : ''}`} />
          </button>

          {langOpen && (
            <div className="ah-popover ah-lang-menu">
              {Object.values(LANGUAGES).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  className={`ah-lang-option ${currentLanguage === lang.id ? 'is-active' : ''}`}
                  onClick={() => {
                    switchLanguage(lang.id);
                    setLangOpen(false);
                  }}
                >
                  <span className="ah-lang-flag">{lang.flag}</span>
                  <span className="ah-lang-option-text">
                    <span>{lang.name}</span>
                    <small>{lang.nativeName}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Section tabs (bottom bar on small screens) */}
        <nav className="ah-tabs" aria-label="Main navigation">
          {LEARN_TABS.map(({ id, label, title }) => {
            const Icon = TAB_ICONS[id];
            return (
              <Link
                key={id}
                href={learnPath(id)}
                className={`ah-tab ${activeTab === id ? 'is-active' : ''}`}
                aria-current={activeTab === id ? 'page' : undefined}
                title={title}
                id={`nav-tab-${id}`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ah-right">
          {/* Progress: streak, hearts, XP in one compact group */}
          <div className="ah-stats" aria-label="Your progress">
            <span className="ah-stat ah-stat-streak" title={`${streak} day streak`}>
              <Flame size={16} />
              {streak}
            </span>
            <button
              type="button"
              className="ah-stat ah-stat-hearts"
              onClick={() => setShowHeartModal(true)}
              title={`${hearts} hearts left. Click to refill.`}
              aria-label={`${hearts} hearts left. Refill hearts`}
            >
              <Heart size={16} />
              {hearts}
            </button>
            <span className="ah-stat ah-stat-xp" title={`${xp} XP earned`}>
              <Sparkles size={16} />
              {xp}
            </span>
          </div>

          {/* Account menu: profile, sound, theme, links, sign out */}
          <div className="ah-menu-anchor" ref={menuRef}>
            <button
              type="button"
              className="ah-avatar-btn"
              onClick={() => {
                setMenuOpen(!menuOpen);
                setLangOpen(false);
              }}
              aria-label="Account and settings"
              aria-expanded={menuOpen}
              id="user-account-button"
            >
              <Avatar profile={profile} size={32} />
            </button>

            {menuOpen && (
              <div className="ah-popover ah-account-menu">
                <div className="ah-account-head">
                  <p className="ah-account-name">{displayName}</p>
                  <p className="ah-account-email">{user?.email || 'Signed in'}</p>
                  <p className="ah-account-sync">
                    {isFirebaseConfigured ? 'Progress synced' : 'Demo mode · saved in this browser'}
                  </p>
                </div>

                <div className="ah-menu-section">
                  <button type="button" className="ah-menu-item" onClick={toggleSound}>
                    {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    <span>Sound</span>
                    <span className="ah-menu-value">{soundEnabled ? 'On' : 'Off'}</span>
                  </button>

                  <div className="ah-theme-row" role="radiogroup" aria-label="Theme">
                    {THEME_OPTIONS.map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={themePreference === id}
                        className={`ah-theme-btn ${themePreference === id ? 'is-active' : ''}`}
                        onClick={() => setThemePreference(id)}
                      >
                        <Icon size={14} />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ah-menu-section">
                  <button type="button" className="ah-menu-item" onClick={() => go('/profile')}>
                    <User size={16} />
                    <span>Profile & settings</span>
                  </button>
                  {canEdit && (
                    <button type="button" className="ah-menu-item" onClick={() => go('/subscribers')} id="header-subscribers-btn">
                      <Mail size={16} />
                      <span>Newsletter subscribers</span>
                    </button>
                  )}
                  {canEdit && (
                    <button type="button" className="ah-menu-item" onClick={() => go('/editor-help')} id="header-editor-help-btn">
                      <HelpCircle size={16} />
                      <span>How to edit the site</span>
                    </button>
                  )}
                  <button type="button" className="ah-menu-item" onClick={() => go('/about')} id="header-about-btn">
                    <Info size={16} />
                    <span>About FliksLingo</span>
                  </button>
                  <button type="button" className="ah-menu-item" onClick={() => go('/contact')} id="header-contact-btn">
                    <Mail size={16} />
                    <span>Contact support</span>
                  </button>
                </div>

                <div className="ah-menu-section">
                  <button
                    type="button"
                    className="ah-menu-item ah-menu-danger"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                      router.replace('/');
                    }}
                  >
                    <LogOut size={16} />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
