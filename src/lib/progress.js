// Weekly XP and daily streak rules, shared by the game state and the leaderboard.
import { isFirebaseConfigured, db, doc, setDoc, collection, getDocs, query, where, limit } from './firebase';

const DAY = 24 * 60 * 60 * 1000;

// Weeks start on Monday 00:00 UTC, so every learner shares the same week.
export function currentWeekId(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

export function daysUntilReset(now = new Date()) {
  const start = new Date(currentWeekId(now) + 'T00:00:00Z');
  const next = start.getTime() + 7 * DAY;
  return Math.max(1, Math.ceil((next - now.getTime()) / DAY));
}

// Whole calendar days (in the learner's own time zone) between two moments.
function daysBetween(earlier, later = new Date()) {
  const a = new Date(earlier);
  if (Number.isNaN(a.getTime())) return Infinity;
  const startA = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const startB = new Date(later.getFullYear(), later.getMonth(), later.getDate());
  return Math.round((startB - startA) / DAY);
}

// The streak to show: it lapses if the learner missed a whole day.
export function effectiveStreak(stored, lastActive, now = new Date()) {
  if (!lastActive) return stored || 0;
  return daysBetween(lastActive, now) <= 1 ? (stored || 0) : 0;
}

// The streak after finishing a lesson now: same day keeps it, the next day adds one.
export function nextStreak(stored, lastActive, now = new Date()) {
  if (!lastActive) return 1;
  const gap = daysBetween(lastActive, now);
  if (gap <= 0) return Math.max(stored || 0, 1);
  if (gap === 1) return (stored || 0) + 1;
  return 1;
}

// Each learner has one public leaderboard entry, holding only what the board shows.
export async function publishLeaderboardEntry(uid, profile, languageId) {
  if (!isFirebaseConfigured || !db || !uid) return;
  const entry = {
    name: String(profile.displayName || 'Learner').slice(0, 40),
    avatar: profile.avatar || 'fox',
    weeklyXp: Math.max(0, Math.round(profile.weeklyXp || 0)),
    weekId: profile.weekId || currentWeekId(),
    streak: Math.max(0, Math.round(profile.streak || 0)),
    language: languageId || profile.currentLanguage || 'spanish',
    updatedAt: new Date().toISOString()
  };
  try {
    await setDoc(doc(db, 'leaderboard', uid), entry);
  } catch (err) {
    console.warn('Leaderboard update failed:', err);
  }
}

// This week's entries, highest XP first.
export async function fetchWeeklyLeaderboard() {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDocs(query(collection(db, 'leaderboard'), where('weekId', '==', currentWeekId()), limit(500)));
  return snap.docs
    .map((d) => ({ uid: d.id, ...d.data() }))
    .filter((e) => e.weeklyXp > 0)
    .sort((a, b) => b.weeklyXp - a.weeklyXp);
}
