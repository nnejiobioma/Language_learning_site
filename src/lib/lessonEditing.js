'use client';

// Everything the in-app lesson editor needs apart from its screen:
// who may edit, reading/saving/deleting lesson files (through the
// admin-only /api/content backend), checking a lesson for
// mistakes, and showing just-saved lessons on the Learn page while the live
// site rebuilds.

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export const QUESTION_TYPES = [
  { type: 'multiple_choice', label: 'Multiple choice' },
  { type: 'fill_blank', label: 'Fill in the blank' },
  { type: 'audio_listen', label: 'Listening' },
  { type: 'scramble', label: 'Build the sentence' },
  { type: 'matching', label: 'Match the pairs' },
];
export const TYPE_LABEL = Object.fromEntries(QUESTION_TYPES.map((t) => [t.type, t.label]));

// Languages written without spaces between words.
export const NO_SPACES = new Set(['japanese', 'mandarin']);

export const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function blankQuestion(type) {
  const id = newId('q');
  switch (type) {
    case 'fill_blank':
      return { id, type, prompt: 'Choose the word that completes the sentence.', sentence: '', options: ['', '', ''], correctAnswer: '', explanation: '' };
    case 'audio_listen':
      return { id, type, prompt: 'What did you hear?', phrase: '', options: ['', '', ''], correctAnswer: '', explanation: '' };
    case 'scramble':
      return { id, type, prompt: '', correctTokens: [], tokens: [], explanation: '' };
    case 'matching':
      return { id, type, prompt: 'Match each word with its meaning.', pairs: [{ native: '', english: '' }, { native: '', english: '' }, { native: '', english: '' }, { native: '', english: '' }], explanation: '' };
    default:
      return { id, type: 'multiple_choice', prompt: '', options: ['', '', '', ''], correctAnswer: '', explanation: '' };
  }
}

const filled = (v) => typeof v === 'string' && v.trim() !== '';

// Problems that would make a question impossible to answer (errors, which
// block saving) or worse for learners (warnings).
export function questionProblems(q) {
  const errors = [];
  const warnings = [];
  const options = (q.options || []).filter(filled);
  const choice = q.type === 'multiple_choice' || q.type === 'fill_blank' || q.type === 'audio_listen';

  if (q.type !== 'fill_blank' && !filled(q.prompt)) errors.push('Write the question or instruction.');
  if (q.type === 'audio_listen' && !filled(q.phrase)) errors.push('Add the sentence that is read aloud.');
  if (q.type === 'fill_blank') {
    const blanks = String(q.sentence || '').split('___').length - 1;
    if (blanks === 0) errors.push('Put ___ (three underscores) in the sentence where the missing word goes.');
    if (blanks > 1) errors.push('Use only one ___ blank.');
  }
  if (choice) {
    if (options.length < 2) errors.push('Add at least two answers.');
    if (!filled(q.correctAnswer)) errors.push('Mark which answer is correct.');
    else if (!options.includes(q.correctAnswer)) errors.push('The correct answer is not in the list of answers.');
    const dupes = options.filter((o, i) => options.indexOf(o) !== i);
    if (dupes.length) errors.push(`"${dupes[0]}" is in the list twice.`);
  }
  if (q.type === 'scramble') {
    const correct = (q.correctTokens || []).filter(filled);
    if (correct.length < 2) errors.push('Type the correct sentence (at least two words).');
    const pool = (q.tokens || []).filter(filled);
    const missing = [];
    correct.forEach((w) => {
      const i = pool.indexOf(w);
      if (i === -1) missing.push(w);
      else pool.splice(i, 1);
    });
    if (missing.length) errors.push(`These words are missing from the tiles: ${missing.join(', ')}`);
  }
  if (q.type === 'matching') {
    const pairs = q.pairs || [];
    if (pairs.length < 2) errors.push('Add at least two pairs.');
    if (pairs.some((p) => !filled(p.native) || !filled(p.english))) errors.push('Fill in both sides of every pair.');
    const left = pairs.map((p) => p.native).filter(filled);
    const right = pairs.map((p) => p.english).filter(filled);
    if (new Set(left).size !== left.length || new Set(right).size !== right.length) {
      errors.push('Each word can only appear once on each side.');
    }
  }
  if (!filled(q.explanation)) warnings.push('No explanation: learners see one after answering.');
  return { errors, warnings };
}

export function lessonProblems(lesson) {
  const errors = [];
  if (!filled(lesson.title)) errors.push({ q: null, msg: 'Give the lesson a title.' });
  if (!(lesson.questions || []).length) errors.push({ q: null, msg: 'Add at least one question.' });
  (lesson.questions || []).forEach((q, i) => {
    questionProblems(q).errors.forEach((msg) => errors.push({ q: i, msg }));
  });
  return errors;
}

// Tidy a lesson before saving: trim text, drop empty answers.
export function cleanLesson(lesson) {
  const t = (v) => (typeof v === 'string' ? v.trim() : v);
  return {
    ...lesson,
    title: t(lesson.title),
    description: t(lesson.description) || '',
    xp: Number(lesson.xp) || 20,
    order: Number(lesson.order) || 1,
    questions: (lesson.questions || []).map((q) => {
      const out = { ...q, prompt: t(q.prompt) || '', explanation: t(q.explanation) || '' };
      if (Array.isArray(q.options)) out.options = q.options.map(t).filter(filled);
      if (typeof q.correctAnswer === 'string') out.correctAnswer = t(q.correctAnswer);
      if (typeof q.sentence === 'string') out.sentence = t(q.sentence);
      if (typeof q.phrase === 'string') out.phrase = t(q.phrase);
      if (Array.isArray(q.tokens)) out.tokens = q.tokens.map(t).filter(filled);
      if (Array.isArray(q.correctTokens)) out.correctTokens = q.correctTokens.map(t).filter(filled);
      if (Array.isArray(q.pairs)) out.pairs = q.pairs.map((p) => ({ ...p, native: t(p.native), english: t(p.english) }));
      return out;
    }),
  };
}

export function newLessonPath(language, title) {
  const slug = String(title || 'lesson')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'lesson';
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}`;
  return `src/data/cms/lessons/${language}-${slug}-${stamp}.json`;
}

// ---- Who may edit ---------------------------------------------------------

async function startEditorSession(user) {
  if (!user || typeof user.getIdToken !== 'function') return false;
  const idToken = await user.getIdToken();
  const res = await fetch('/api/admin/session', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  return res.ok;
}

// true once the signed-in learner is one of the site's editors (an editor
// session is started for them automatically), false otherwise.
export function useCanEditLessons() {
  const { user } = useAuth();
  const [canEdit, setCanEdit] = useState(false);
  const uid = user?.uid;

  useEffect(() => {
    let cancelled = false;
    setCanEdit(false);
    if (!uid) return undefined;
    const notEditorKey = `fl_not_editor_${uid}`;
    if (sessionStorage.getItem(notEditorKey)) return undefined;
    (async () => {
      try {
        // A session left by someone else on this browser doesn't count.
        const res = await fetch('/api/admin/session', { credentials: 'same-origin' });
        const held = res.ok ? (await res.json()).email : '';
        let ok = Boolean(held) && (held === 'local-dev' || held === String(user.email || '').toLowerCase());
        if (!ok) ok = await startEditorSession(user);
        if (cancelled) return;
        if (ok) setCanEdit(true);
        else sessionStorage.setItem(notEditorKey, '1');
      } catch {
        // Not an editor, or offline: no edit buttons.
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  return canEdit;
}

// ---- Reading and saving ---------------------------------------------------

async function editorApi(user, action, params) {
  const call = () =>
    fetch('/api/content', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, params }),
    });
  let res = await call();
  if (res.status === 401 && (await startEditorSession(user))) res = await call();
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `The server answered ${res.status}.`);
  return body;
}

// Any content file (a lesson, or a course file for flashcards).
export async function readContentFile(user, path) {
  const { data } = await editorApi(user, 'getEntry', { path });
  return JSON.parse(data);
}

export async function saveContentFile(user, path, content, message) {
  await editorApi(user, 'persistEntry', {
    dataFiles: [{ path, raw: `${JSON.stringify(content, null, 2)}\n` }],
    options: { commitMessage: message },
  });
}

export const readLessonFile = readContentFile;
export const saveLessonFile = saveContentFile;

export async function deleteLessonFile(user, path, message) {
  await editorApi(user, 'deleteFiles', { paths: [path], options: { commitMessage: message } });
}

// ---- Just-saved lessons ---------------------------------------------------
// The Learn page is built into the site, so a saved lesson only shows for
// everyone once the site has rebuilt (a few minutes). Until then the editor's
// own browser shows its saved version, so the change is visible at once.

const OVERRIDES_KEY = 'fl_lesson_edits';
const OVERRIDE_TTL_MS = 20 * 60 * 1000;
const listeners = new Set();

function readOverrides() {
  try {
    const all = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
    const now = Date.now();
    return Object.fromEntries(Object.entries(all).filter(([, o]) => now - o.savedAt < OVERRIDE_TTL_MS));
  } catch {
    return {};
  }
}

function writeOverrides(next) {
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(next));
  listeners.forEach((fn) => fn(next));
}

// file: the lesson file as saved, or null when deleted.
export function rememberSavedLesson(path, file) {
  writeOverrides({ ...readOverrides(), [path]: { file, savedAt: Date.now() } });
}

export function useSavedLessonOverrides(enabled) {
  const [overrides, setOverrides] = useState({});
  useEffect(() => {
    if (!enabled) {
      setOverrides({});
      return undefined;
    }
    setOverrides(readOverrides());
    listeners.add(setOverrides);
    return () => listeners.delete(setOverrides);
  }, [enabled]);
  return overrides;
}

// Apply just-saved lessons to a course's units. sources: lesson id -> { path }.
export function applySavedLessons(units, language, overrides, sources) {
  const entries = Object.entries(overrides || {});
  if (!entries.length) return units;
  const pathOf = (lesson) => sources[lesson.id]?.path;
  const byPath = new Map(entries);
  const strip = ({ language: _l, unit: _u, order: _o, ...lesson }) => ({ ...lesson, _justSaved: true });

  return units.map((unit) => {
    // Lessons already in this unit, with saved versions swapped in.
    let lessons = unit.lessons
      .map((lesson, i) => {
        const path = pathOf(lesson);
        const o = path && byPath.get(path);
        const order = sources[lesson.id]?.order ?? i + 1;
        if (!o) return { lesson, order };
        if (!o.file || o.file.unit !== unit.id) return null; // deleted or moved away
        return { lesson: strip(o.file), order: Number(o.file.order) || order };
      })
      .filter(Boolean);
    // New lessons saved into this unit.
    const known = new Set(unit.lessons.map(pathOf).filter(Boolean));
    entries.forEach(([path, o]) => {
      if (o.file && o.file.language === language && o.file.unit === unit.id && !known.has(path)) {
        lessons.push({ lesson: strip(o.file), order: Number(o.file.order) || lessons.length + 1 });
      }
    });
    lessons = lessons.sort((a, b) => a.order - b.order).map((x) => x.lesson);
    return { ...unit, lessons };
  });
}

// ---- Just-saved flashcards ------------------------------------------------
// Flashcards live in the course file (customFlashcards). After a save, the
// editor's browser uses the saved list until the site has rebuilt.

const CARDS_KEY = 'fl_card_edits';
const cardListeners = new Set();

function readCardOverrides() {
  try {
    const all = JSON.parse(localStorage.getItem(CARDS_KEY) || '{}');
    const now = Date.now();
    return Object.fromEntries(Object.entries(all).filter(([, o]) => now - o.savedAt < OVERRIDE_TTL_MS));
  } catch {
    return {};
  }
}

export function rememberSavedCards(language, cards) {
  const next = { ...readCardOverrides(), [language]: { cards, savedAt: Date.now() } };
  try {
    localStorage.setItem(CARDS_KEY, JSON.stringify(next));
  } catch {
    // Storage full: the change still shows once the site has rebuilt.
  }
  cardListeners.forEach((fn) => fn(next));
}

// The flashcards to show: the just-saved list for this language, if any.
export function useSavedCards(enabled, language, cards) {
  const [overrides, setOverrides] = useState({});
  useEffect(() => {
    if (!enabled) {
      setOverrides({});
      return undefined;
    }
    setOverrides(readCardOverrides());
    cardListeners.add(setOverrides);
    return () => cardListeners.delete(setOverrides);
  }, [enabled]);
  const saved = overrides[language]?.cards;
  if (!saved) return cards;
  // Keep any extra fields the site adds to a card it already knows.
  const known = new Map(cards.map((c) => [c.id, c]));
  return saved.filter((c) => c && (c.front || c.back)).map((c) => ({ ...(known.get(c.id) || {}), ...c }));
}

// ---- Culture tab: just-saved proverb, tips and slang (same idea as flashcards) ----

const CULTURE_KEY = 'fl_culture_edits';
const cultureListeners = new Set();

function readCultureOverrides() {
  try {
    const all = JSON.parse(localStorage.getItem(CULTURE_KEY) || '{}');
    const now = Date.now();
    return Object.fromEntries(Object.entries(all).filter(([, o]) => now - o.savedAt < OVERRIDE_TTL_MS));
  } catch {
    return {};
  }
}

export function rememberSavedCulture(language, vault) {
  const next = { ...readCultureOverrides(), [language]: { vault, savedAt: Date.now() } };
  try {
    localStorage.setItem(CULTURE_KEY, JSON.stringify(next));
  } catch {
    // Storage full: the change still shows once the site has rebuilt.
  }
  cultureListeners.forEach((fn) => fn(next));
}

// The culture data to show: the just-saved version for this language, merged
// the same way the site merges the course file over its built-in data.
export function useSavedCulture(enabled, language, vault) {
  const [overrides, setOverrides] = useState({});
  useEffect(() => {
    if (!enabled) {
      setOverrides({});
      return undefined;
    }
    setOverrides(readCultureOverrides());
    cultureListeners.add(setOverrides);
    return () => cultureListeners.delete(setOverrides);
  }, [enabled]);
  const saved = overrides[language]?.vault;
  if (!saved) return vault;
  return {
    ...vault,
    proverbOfDay: saved.proverbOfDay?.proverb ? { ...vault.proverbOfDay, ...saved.proverbOfDay } : vault.proverbOfDay,
    cultureTips: saved.cultureTips?.length ? saved.cultureTips : vault.cultureTips,
    slangs: saved.slangs?.length ? saved.slangs : vault.slangs,
  };
}

// ---- About and Contact pages: just-saved page text ----

const PAGES_KEY = 'fl_page_edits';
const pageListeners = new Set();

function readPageOverrides() {
  try {
    const all = JSON.parse(localStorage.getItem(PAGES_KEY) || '{}');
    const now = Date.now();
    return Object.fromEntries(Object.entries(all).filter(([, o]) => now - o.savedAt < OVERRIDE_TTL_MS));
  } catch {
    return {};
  }
}

export function rememberSavedPage(path, data) {
  const next = { ...readPageOverrides(), [path]: { data, savedAt: Date.now() } };
  try {
    localStorage.setItem(PAGES_KEY, JSON.stringify(next));
  } catch {
    // Storage full: the change still shows once the site has rebuilt.
  }
  pageListeners.forEach((fn) => fn(next));
}

// The page text to show: the editor's just-saved version, if any. Only an
// editor's browser ever holds one.
export function useSavedPageData(path, data) {
  const [overrides, setOverrides] = useState({});
  useEffect(() => {
    setOverrides(readPageOverrides());
    pageListeners.add(setOverrides);
    return () => pageListeners.delete(setOverrides);
  }, []);
  return overrides[path]?.data || data;
}
