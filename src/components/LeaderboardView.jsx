'use client';

import React, { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES, LEADERBOARD_DATA } from '../data/languages';
import { isFirebaseConfigured } from '../lib/firebase';
import { fetchWeeklyLeaderboard, daysUntilReset } from '../lib/progress';
import { getAvatar } from './Avatar';
import { Crown, Flame, Medal, CalendarClock, Info } from 'lucide-react';
import './leaderboard.css';

const languageName = (id) => LANGUAGES[id]?.name || id || '';
// Real entries store an avatar id ('fox'); sample entries store an emoji.
const avatarEmoji = (a) => (a && /^[a-z]+$/.test(a) ? getAvatar(a).emoji : a || getAvatar().emoji);

export default function LeaderboardView() {
  const { weeklyXp, streak, currentLanguage } = useGame();
  const { user, profile } = useAuth();
  const live = isFirebaseConfigured;

  const [entries, setEntries] = useState(null); // null = loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    fetchWeeklyLeaderboard()
      .then((list) => { if (!cancelled) setEntries(list || []); })
      .catch((err) => {
        console.warn('Could not load the leaderboard:', err);
        if (!cancelled) { setFailed(true); setEntries([]); }
      });
    return () => { cancelled = true; };
  }, [live]);

  const me = {
    uid: user?.uid || 'me',
    name: profile?.displayName || user?.displayName || 'You',
    avatar: profile?.avatar || 'fox',
    weeklyXp,
    streak,
    language: currentLanguage,
    isCurrentUser: true
  };

  // Real league: everyone with XP this week, with your own row kept up to date.
  // Without Firebase (demo mode) the sample learners from the CMS stand in.
  let others;
  if (live) {
    others = (entries || []).filter((e) => e.uid !== me.uid);
  } else {
    others = LEADERBOARD_DATA.map((e) => ({
      uid: e.name, name: e.name, avatar: e.avatar, weeklyXp: e.xp, streak: e.streak, language: e.language
    }));
  }
  const ranked = [...others, ...(me.weeklyXp > 0 ? [me] : [])]
    .sort((a, b) => b.weeklyXp - a.weeklyXp)
    .map((e, i) => ({ ...e, rank: i + 1 }));
  const top3 = ranked.slice(0, 3);
  const loading = live && entries === null;
  const days = daysUntilReset();

  return (
    <div className="leaderboard-container">
      <div className="leaderboard-header">
        <h2 className="leaderboard-title">Weekly Champions Leaderboard</h2>
        <p className="leaderboard-subtitle">
          Earn XP in lessons this week to climb the league. Everyone starts again from zero each Monday.
        </p>
        <span className="leaderboard-reset">
          <CalendarClock size={15} /> Resets in {days} day{days === 1 ? '' : 's'}
        </span>
      </div>

      {!live && (
        <p className="leaderboard-note">
          <Info size={16} /> Sample league: these learners are examples shown while the site runs without its database.
        </p>
      )}
      {failed && (
        <p className="leaderboard-note is-error">
          <Info size={16} /> The leaderboard couldn&apos;t be loaded right now. Your own weekly XP is shown below.
        </p>
      )}

      {loading ? (
        <div className="leaderboard-empty">Loading this week&apos;s league…</div>
      ) : (
        <>
          {top3.length > 0 && (
            <div className="podium-row">
              {[1, 0, 2].map((i) => top3[i] && (
                <div key={top3[i].uid} className={`podium-card rank-${i + 1}`}>
                  <div className={`podium-crown ${['gold', 'silver', 'bronze'][i]}`}>
                    {i === 0 ? <Crown size={32} /> : <Medal size={24} />}
                  </div>
                  <div className={`podium-avatar${i === 0 ? ' large' : ''}`}>{avatarEmoji(top3[i].avatar)}</div>
                  <span className={`podium-name${i === 0 ? ' highlight' : ''}`}>
                    {top3[i].name}{top3[i].isCurrentUser ? ' (you)' : ''}
                  </span>
                  <span className={`podium-xp${i === 0 ? ' gold-xp' : ''}`}>{top3[i].weeklyXp} XP</span>
                  <div className={`podium-stand stand-${i + 1}`}>
                    <span className="podium-rank-num">#{i + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="leaderboard-table-card">
            <div className="table-header-row">
              <span className="th-cell rank-col">Rank</span>
              <span className="th-cell learner-col">Learner</span>
              <span className="th-cell lang-col">Language</span>
              <span className="th-cell streak-col">Streak</span>
              <span className="th-cell xp-col">XP this week</span>
            </div>

            <div className="table-body">
              {ranked.length === 0 && (
                <div className="leaderboard-empty">No one has earned XP yet this week. Finish a lesson to take first place!</div>
              )}
              {ranked.map((entry) => (
                <div key={entry.uid} className={`table-row ${entry.isCurrentUser ? 'current-user-row' : ''}`}>
                  <div className="td-cell rank-col">
                    <span className={`rank-number-badge rank-${entry.rank}`}>
                      {entry.rank <= 3 ? ['🥇', '🥈', '🥉'][entry.rank - 1] : `#${entry.rank}`}
                    </span>
                  </div>
                  <div className="td-cell learner-col">
                    <span className="table-avatar">{avatarEmoji(entry.avatar)}</span>
                    <div className="learner-names">
                      <span className="learner-title">{entry.name}</span>
                      {entry.isCurrentUser && <span className="you-pill">You</span>}
                    </div>
                  </div>
                  <div className="td-cell lang-col">
                    <span className="lang-tag-pill">{languageName(entry.language)}</span>
                  </div>
                  <div className="td-cell streak-col">
                    <div className="table-streak-wrap">
                      <Flame size={16} className="flame-orange" />
                      <span>{entry.streak} day{entry.streak === 1 ? '' : 's'}</span>
                    </div>
                  </div>
                  <div className="td-cell xp-col">
                    <span className="table-xp-val">{entry.weeklyXp} XP</span>
                  </div>
                </div>
              ))}

              {me.weeklyXp === 0 && (
                <div className="table-row current-user-row is-unranked">
                  <div className="td-cell rank-col"><span className="rank-number-badge">–</span></div>
                  <div className="td-cell learner-col">
                    <span className="table-avatar">{avatarEmoji(me.avatar)}</span>
                    <div className="learner-names">
                      <span className="learner-title">{me.name}</span>
                      <span className="you-pill">You</span>
                    </div>
                  </div>
                  <div className="td-cell unranked-hint">Earn XP in a lesson to join this week&apos;s league</div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
