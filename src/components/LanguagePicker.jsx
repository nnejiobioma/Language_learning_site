'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { soundEngine } from '../lib/audio';
import { useCanEditLessons } from '../lib/lessonEditing';
import LanguageEditor from './LanguageEditor';

const SOUND_KEY = 'lingo_landing_sound';
// A pentatonic scale, so any card played after any other sounds pleasant.
const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

// One shared, loud-but-safe output: a compressor stops loud notes from clipping.
let audio = null;
function getAudio() {
  if (typeof window === 'undefined') return null;
  if (!audio) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 4;
    const master = ctx.createGain();
    master.gain.value = 1.4;
    comp.connect(master);
    master.connect(ctx.destination);
    audio = { ctx, out: comp };
  }
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio;
}

function tone(freq, start, length, peak, retry = true) {
  const a = getAudio();
  if (!a) return;
  if (a.ctx.state !== 'running') {
    // The first tap unlocks audio a moment later; play once it is ready.
    if (retry) a.ctx.resume().then(() => tone(freq, start, length, peak, false)).catch(() => {});
    return;
  }
  const t = a.ctx.currentTime + start;
  for (const [type, mult, level] of [['triangle', 1, peak], ['sine', 2, peak * 0.35]]) {
    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * mult, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain);
    gain.connect(a.out);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
}

const hoverChime = (i) => tone(NOTES[i % NOTES.length], 0, 0.32, 0.55);
const selectChime = (i) => {
  const base = NOTES[i % NOTES.length];
  tone(base, 0, 0.25, 0.6);
  tone(base * 1.25, 0.09, 0.25, 0.6);
  tone(base * 1.5, 0.18, 0.45, 0.7);
};

// "你好！你吃了吗？(Nǐ hǎo!)" → speak only the language itself.
const speakable = (text = '') => text.replace(/\s*\([^)]*\)\s*/g, ' ').trim();

export default function LanguagePicker({ languages }) {
  const router = useRouter();
  const gridRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  // Editors (the site's admin accounts) can pick a language to edit.
  const canEdit = useCanEditLessons();
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState('');
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 12000);
    return () => clearTimeout(t);
  }, [toast]);
  const [speakingId, setSpeakingId] = useState(null);

  useEffect(() => {
    if (localStorage.getItem(SOUND_KEY) === 'off') setSoundOn(false);
    // Voices load asynchronously in some browsers; ask early so the first click has one.
    window.speechSynthesis?.getVoices();

    // Browsers only allow sound after the visitor interacts with the page.
    const unlock = () => getAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    const el = gridRef.current;
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); io.disconnect(); }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => {
      io.disconnect();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    localStorage.setItem(SOUND_KEY, next ? 'on' : 'off');
    if (next) { getAudio(); tone(783.99, 0, 0.3, 0.6); }
    else window.speechSynthesis?.cancel();
  };

  const handleClick = (e, lang, i) => {
    // Let ctrl/cmd/shift-click and middle-click open a new tab as usual.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const href = e.currentTarget.getAttribute('href');
    if (!soundOn) { router.push(href); return; }

    getAudio();
    selectChime(i);
    setSpeakingId(lang.id);
    let gone = false;
    const go = () => { if (!gone) { gone = true; router.push(href); } };
    // Speak the greeting, then move on; never wait more than 3.5 seconds.
    setTimeout(() => soundEngine.speak(speakable(lang.greeting), lang.id, { rate: 0.95, onEnd: () => setTimeout(go, 250) }), 300);
    setTimeout(go, 3500);
  };

  return (
    <>
      <div className="lp-lang-toolbar">
        <button
          type="button"
          className={`lp-sound-toggle${soundOn ? ' is-on' : ''}`}
          onClick={toggleSound}
          aria-pressed={soundOn}
          id="landing-sound-toggle"
        >
          <span aria-hidden="true">{soundOn ? '🔊' : '🔇'}</span>
          {soundOn ? 'Sound on: tap a language to hear it' : 'Sound off'}
        </button>
        {canEdit && (
          <label className="lesson-edit-btn lp-lang-edit">
            <span aria-hidden="true">✎</span>
            <select
              value=""
              onChange={(e) => setEditing(languages.find((l) => l.id === e.target.value) || null)}
              aria-label="Edit a language"
            >
              <option value="">Edit a language…</option>
              {languages.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      {editing && (
        <LanguageEditor
          lang={editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            setToast(message);
          }}
        />
      )}
      {toast && (
        <div className="editor-toast" role="status">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} aria-label="Dismiss">✕</button>
        </div>
      )}
      <div ref={gridRef} className={`lp-lang-grid${visible ? ' is-visible' : ''}`}>
        {languages.map((lang, i) => (
          <a
            key={lang.id}
            href={`/learn?lang=${lang.id}`}
            className={`lp-lang-card${speakingId === lang.id ? ' is-speaking' : ''}`}
            id={`landing-lang-${lang.id}`}
            style={{ '--acc': lang.accentColor || 'var(--lp-green)', '--i': i }}
            onMouseEnter={() => soundOn && hoverChime(i)}
            onFocus={() => soundOn && hoverChime(i)}
            onClick={(e) => handleClick(e, lang, i)}
          >
            <span className="lp-lang-badge">
              <img src={lang.badge} alt="" className="lp-lang-img" loading="lazy" />
            </span>
            <span className="lp-lang-meta">
              <span className="lp-lang-name">{lang.name}</span>
              <span className="lp-lang-sub">
                <span className="lp-lang-native">{lang.nativeName}</span>
                <span className="lp-lang-greeting">
                  <span className="lp-wave" aria-hidden="true"><i /><i /><i /><i /></span>
                  {speakable(lang.greeting)}
                </span>
              </span>
            </span>
            <span className="lp-lang-arrow" aria-hidden="true">→</span>
          </a>
        ))}
      </div>
    </>
  );
}
