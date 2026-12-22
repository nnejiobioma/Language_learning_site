'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES, LEADERBOARD_DATA } from '../data/languages';
import { isFirebaseConfigured } from '../lib/firebase';
import { fetchWeeklyLeaderboard, daysUntilReset } from '../lib/progress';
import { getAvatar } from './Avatar';
import { Crown, Flame, CalendarClock, Info, Trophy, TrendingUp } from 'lucide-react';
import './leaderboard.css';

// Entries store a language id ('igbo'); sample entries store a name ('Spanish').
const languageInfo = (x) => {
  const lang = LANGUAGES[x] || Object.values(LANGUAGES).find((l) => l.name === x || l.nativeName === x);
  return { name: lang?.name || x || '', badge: lang?.badge || null };
};
// Real entries store an avatar id ('fox'); sample entries store an emoji.
const avatarFor = (a) => (a && /^[a-z]+$/.test(a)
  ? getAvatar(a)
  : { emoji: a || getAvatar().emoji, bg: 'linear-gradient(135deg, var(--surface-2), var(--border))' });

// size: 'xl' (podium winner), 'lg' (podium, banner) or 'md' (table rows)
function AvatarBubble({ avatar, size = 'md' }) {
  const av = avatarFor(avatar);
  return <span className={`lb-avatar size-${size}`} style={{ background: av.bg }}>{av.emoji}</span>;
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Number(n || 0).toLocaleString('en-US');

// Counts a number up from where it was (0 at first) to its new value.
function CountUp({ value, delay = 0, run = true, duration = 900 }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (!run) return undefined;
    const start = from.current;
    from.current = value;
    if (start === value || reducedMotion()) { setShown(value); return undefined; }
    let raf;
    const t0 = performance.now() + delay;
    const step = (now) => {
      const p = Math.min(1, Math.max(0, (now - t0) / duration));
      setShown(Math.round(start + (value - start) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, run, delay, duration]);
  return fmt(shown);
}

// True once the element has scrolled into view (and stays true).
function useInView(ref) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect(); }
    }, { rootMargin: '0px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

// The league is re-read when you come back to the tab, at most this often.
const MIN_REFRESH_GAP_MS = 30 * 1000;

const MEDALS = ['🥇', '🥈', '🥉'];
const PLACES = ['gold', 'silver', 'bronze'];

function LeaderRow({ entry, idx, leaderXp, move, registerRow }) {
  const ref = useRef(null);
  const visible = useInView(ref);
  const lang = languageInfo(entry.language);
  const delay = Math.min(idx, 12) * 45;
  const setRef = (el) => { ref.current = el; registerRow(entry.uid, el); };
  return (
    <div
      ref={setRef}
      className={`table-row${entry.isCurrentUser ? ' current-user-row' : ''}${entry.rank <= 3 ? ` top-${entry.rank}` : ''}${visible ? ' is-visible' : ''}${move ? ` moved-${move > 0 ? 'up' : 'down'}` : ''}`}
      style={{ '--delay': `${delay}ms` }}
    >
      <div className="td-cell rank-col">
        <span className={`rank-chip${entry.rank <= 3 ? ` ${PLACES[entry.rank - 1]}` : ''}`}>
          {entry.rank <= 3 ? MEDALS[entry.rank - 1] : entry.rank}
        </span>
        {move ? (
          <span className={`rank-move ${move > 0 ? 'up' : 'down'}`} aria-label={`${move > 0 ? 'Up' : 'Down'} ${Math.abs(move)}`}>
            {move > 0 ? '▲' : '▼'}{Math.abs(move)}
          </span>
        ) : null}
      </div>
      <div className="td-cell learner-col">
        <AvatarBubble avatar={entry.avatar} />
        <div className="learner-names">
          <span className="learner-title">
            <span className="learner-name">{entry.name}</span>
            {entry.isCurrentUser && <span className="you-pill">You</span>}
          </span>
          <span className="lang-tag-pill">
            {lang.badge && <img src={lang.badge} alt="" className="lang-tag-badge" loading="lazy" />}
            {lang.name}
          </span>
        </div>
      </div>
      <div className="td-cell streak-col">
        <span className={`table-streak-wrap${entry.streak >= 7 ? ' is-hot' : ''}`}>
          <Flame size={15} /> {entry.streak} day{entry.streak === 1 ? '' : 's'}
        </span>
      </div>
      <div className="td-cell xp-col">
        <span className="table-xp-val"><CountUp value={entry.weeklyXp} run={visible} delay={delay + 150} /> XP</span>
        <span className="xp-bar" aria-hidden="true">
          <span style={{ width: `${Math.max(4, Math.round((entry.weeklyXp / leaderXp) * 100))}%` }} />
        </span>
      </div>
    </div>
  );
}

export default function LeaderboardView() {
  const { weeklyXp, streak, currentLanguage } = useGame();
  const { user, profile } = useAuth();
  const live = isFirebaseConfigured;

  const [entries, setEntries] = useState(null); // null = loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!live) return undefined;
    let cancelled = false;
    const load = (first) => fetchWeeklyLeaderboard()
      .then((list) => { if (!cancelled) { setEntries(list || []); setFailed(false); } })
      .catch((err) => {
        console.warn('Could not load the leaderboard:', err);
        // Keep showing the last good list if a later refresh fails.
        if (!cancelled && first) { setFailed(true); setEntries([]); }
      });
    load(true);
    let lastLoad = Date.now();
    const onReturn = () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastLoad < MIN_REFRESH_GAP_MS) return;
      lastLoad = Date.now();
      load(false);
    };
    document.addEventListener('visibilitychange', onReturn);
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onReturn); };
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
  const leaderXp = ranked[0]?.weeklyXp || 1;
  const mine = ranked.find((e) => e.isCurrentUser);
  const ahead = mine && mine.rank > 1 ? ranked[mine.rank - 2] : null;

  // When ranks change (a refresh, or you earn XP), rows glide to their new
  // place and show how many places they moved for a few seconds.
  const rowEls = useRef(new Map());
  const lastTops = useRef(new Map());
  const lastRanks = useRef(null);
  const [moves, setMoves] = useState({});
  const registerRow = (uid, el) => { if (el) rowEls.current.set(uid, el); else rowEls.current.delete(uid); };
  const rankKey = ranked.map((e) => `${e.uid}:${e.rank}`).join('|');

  useLayoutEffect(() => {
    const tops = new Map();
    rowEls.current.forEach((el, uid) => tops.set(uid, el.offsetTop));
    if (!reducedMotion()) {
      rowEls.current.forEach((el, uid) => {
        const before = lastTops.current.get(uid);
        const dy = before == null ? 0 : before - tops.get(uid);
        if (Math.abs(dy) > 1 && el.animate) {
          el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }],
            { duration: 650, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
        }
      });
    }
    lastTops.current = tops;
  }, [rankKey]);

  useEffect(() => {
    // Ranks seen while the league is still loading don't count as a move.
    if (loading) { lastRanks.current = null; return undefined; }
    const now = new Map(ranked.map((e) => [e.uid, e.rank]));
    const prev = lastRanks.current;
    lastRanks.current = now;
    if (!prev) return undefined;
    const changed = {};
    now.forEach((rank, uid) => {
      const was = prev.get(uid);
      if (was && was !== rank) changed[uid] = was - rank; // positive = moved up
    });
    if (!Object.keys(changed).length) return undefined;
    setMoves(changed);
    const t = setTimeout(() => setMoves({}), 3500);
    return () => clearTimeout(t);
  }, [rankKey, loading]);

  return (
    <div className="leaderboard-container">
      {/* Banner: title, reset countdown and your own standing */}
      <section className="lb-hero">
        <div className="lb-hero-text">
          <span className="lb-hero-kicker"><Trophy size={15} /> This week&apos;s league</span>
          <h2 className="leaderboard-title">Weekly Champions</h2>
          <p className="leaderboard-subtitle">
            Earn XP in lessons to climb the league. Everyone starts again from zero each Monday.
          </p>
          <span className="leaderboard-reset">
            <CalendarClock size={15} /> Resets in {days} day{days === 1 ? '' : 's'}
          </span>
        </div>
        <div className="lb-standing">
          <AvatarBubble avatar={me.avatar} size="lg" />
          <div className="lb-standing-text">
            <span className="lb-standing-label">Your place</span>
            <span className="lb-standing-rank">{mine ? <>#<CountUp value={mine.rank} duration={700} /></> : '—'}</span>
            <span className="lb-standing-xp"><CountUp value={me.weeklyXp} delay={200} /> XP this week</span>
          </div>
          <p className="lb-standing-tip">
            <TrendingUp size={14} />
            {!mine
              ? 'Finish a lesson to join the league'
              : ahead
                ? `${ahead.weeklyXp - mine.weeklyXp + 1} XP to pass ${ahead.name.split(' ')[0]}`
                : 'You’re in first place!'}
          </p>
        </div>
      </section>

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
                <div key={top3[i].uid} className={`podium-card rank-${i + 1}${top3[i].isCurrentUser ? ' is-you' : ''}`}>
                  {i === 0 && <Crown size={34} className="podium-crown" />}
                  <div className={`podium-ring ${PLACES[i]}`}>
                    <AvatarBubble avatar={top3[i].avatar} size={i === 0 ? 'xl' : 'lg'} />
                    <span className="podium-medal">{MEDALS[i]}</span>
                  </div>
                  <span className="podium-name">{top3[i].name}{top3[i].isCurrentUser ? ' (you)' : ''}</span>
                  <span className="podium-xp"><CountUp value={top3[i].weeklyXp} delay={300 + i * 100} /> XP</span>
                  <div className={`podium-stand stand-${i + 1}`}>
                    <span className="podium-rank-num">{i + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="leaderboard-table-card">
            <div className="table-header-row">
              <span className="th-cell rank-col">Rank</span>
              <span className="th-cell learner-col">Learner</span>
              <span className="th-cell streak-col">Streak</span>
              <span className="th-cell xp-col">XP this week</span>
            </div>

            <div className="table-body">
              {ranked.length === 0 && (
                <div className="leaderboard-empty">No one has earned XP yet this week. Finish a lesson to take first place!</div>
              )}
              {ranked.map((entry, idx) => (
                <LeaderRow
                  key={entry.uid}
                  entry={entry}
                  idx={idx}
                  leaderXp={leaderXp}
                  move={moves[entry.uid]}
                  registerRow={registerRow}
                />
              ))}

              {me.weeklyXp === 0 && (
                <div className="table-row current-user-row is-unranked">
                  <div className="td-cell rank-col"><span className="rank-chip">–</span></div>
                  <div className="td-cell learner-col">
                    <AvatarBubble avatar={me.avatar} />
                    <div className="learner-names">
                      <span className="learner-title"><span className="learner-name">{me.name}</span><span className="you-pill">You</span></span>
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
