'use client';

// The in-app editor for a language's name, greeting, motto, colours and badge,
// for the site's editors only. These live in src/data/cms/languages_meta.json,
// but a course file (src/data/cms/curricula/<id>.json) can also set the name,
// native name, flag, greeting, motto and description, and those win. So a save
// updates the language list, then the same fields in the course file where the
// course file sets them, so both stay in step.

import React, { useEffect, useState } from 'react';
import { Loader2, Save, Volume2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { soundEngine } from '../lib/audio';
import { readContentFile, saveContentFile } from '../lib/lessonEditing';
import './lessonEditor.css';

const META_PATH = 'src/data/cms/languages_meta.json';

const FIELDS = [
  { key: 'name', label: 'Name in English', required: true },
  { key: 'nativeName', label: 'Name in the language itself', required: true },
  { key: 'greeting', label: 'Greeting (spoken on the home page)', required: true, speak: true },
  { key: 'motto', label: 'One-line motto', area: true },
  { key: 'description', label: 'Description', area: true },
  { key: 'flag', label: 'Flag or short code', short: true },
  { key: 'badge', label: 'Badge picture', hint: 'The address of a picture on this site, for example /images/spanish_badge.jpg.' },
  { key: 'accentColor', label: 'Main colour', color: true },
  { key: 'secondaryColor', label: 'Second colour', color: true },
];

// Course-file keys that override the language list, by language-list key.
const COURSE_KEYS = { name: 'title', nativeName: 'nativeName', flag: 'flag', greeting: 'greeting', motto: 'motto', description: 'description' };

const HEX = /^#[0-9a-f]{6}$/i;

/** lang: the language as the site shows it ({ id, name, nativeName, greeting, ... }). onSaved(message) */
export default function LanguageEditor({ lang, onClose, onSaved }) {
  const { user } = useAuth();
  const [item, setItem] = useState(() => Object.fromEntries(FIELDS.map((f) => [f.key, lang[f.key] || ''])));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => {
    setItem((c) => ({ ...c, [k]: v }));
    setDirty(true);
    setError('');
  };

  const close = () => {
    if (dirty && !window.confirm('Leave without saving? Your changes will be lost.')) return;
    onClose();
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  });

  const save = async () => {
    const clean = Object.fromEntries(FIELDS.map((f) => [f.key, String(item[f.key] || '').trim()]));
    const problems = [];
    FIELDS.forEach((f) => {
      if (f.required && !clean[f.key]) problems.push(`fill in “${f.label}”`);
      if (f.color && clean[f.key] && !HEX.test(clean[f.key])) problems.push(`“${f.label}” must look like #10b981`);
    });
    if (clean.badge && !/^(\/|https:\/\/)/.test(clean.badge)) problems.push('the badge picture must start with / or https://');
    if (problems.length) {
      setError(`Fix these first: ${problems.join("; ")}.`);
      return;
    }
    setBusy(true);
    try {
      const message = `Edit language: ${clean.name} (in-app editor)`;

      // 1. The language list.
      const meta = await readContentFile(user, META_PATH);
      const list = Array.isArray(meta.languages) ? [...meta.languages] : [];
      const at = list.findIndex((l) => l.id === lang.id);
      const kept = Object.fromEntries(Object.entries(clean).filter(([, v]) => v));
      if (at === -1) list.push({ id: lang.id, ...kept });
      else {
        list[at] = { ...list[at], ...kept };
        FIELDS.forEach((f) => {
          if (!clean[f.key]) delete list[at][f.key];
        });
      }
      await saveContentFile(user, META_PATH, { ...meta, languages: list }, message);

      // 2. The course file, where it sets the same things.
      const coursePath = `src/data/cms/curricula/${lang.id}.json`;
      let course = null;
      try {
        course = await readContentFile(user, coursePath);
      } catch {
        course = null; // No course file: nothing to keep in step.
      }
      if (course) {
        const next = { ...course };
        let changed = false;
        Object.entries(COURSE_KEYS).forEach(([k, ck]) => {
          if (course[ck] && course[ck] !== clean[k]) {
            if (clean[k]) next[ck] = clean[k];
            else delete next[ck];
            changed = true;
          }
        });
        if (changed) await saveContentFile(user, coursePath, next, message);
      }

      onSaved(`${clean.name} saved. The site updates for everyone, you included, in about 2–3 minutes, once it has rebuilt.`);
    } catch (e) {
      setError(`Not saved: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const accent = HEX.test(item.accentColor) ? item.accentColor : '#10b981';

  return (
    <div className="le-overlay fe-overlay" role="dialog" aria-modal="true" aria-labelledby="lge-title" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="fe-dialog">
        <header className="fe-head">
          <div>
            <p className="le-kicker">Edit language</p>
            <h2 id="lge-title">{item.name || lang.name}</h2>
          </div>
          <button type="button" className="le-icon-btn le-close" onClick={close} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="fe-body">
          <div className="fe-form">
            {FIELDS.map((f) => (
              <label key={f.key} className="le-field">
                <span className="le-label">{f.label}{f.required ? '' : ' (optional)'}</span>
                {f.area ? (
                  <textarea rows={f.key === 'description' ? 3 : 2} value={item[f.key]} onChange={(e) => set(f.key, e.target.value)} />
                ) : f.color ? (
                  <div className="le-inline">
                    <input type="color" className="lge-swatch" value={HEX.test(item[f.key]) ? item[f.key] : '#10b981'} onChange={(e) => set(f.key, e.target.value)} aria-label={`${f.label} picker`} />
                    <input value={item[f.key]} onChange={(e) => set(f.key, e.target.value)} placeholder="#10b981" />
                  </div>
                ) : f.speak ? (
                  <div className="le-inline">
                    <input value={item[f.key]} onChange={(e) => set(f.key, e.target.value)} />
                    <button type="button" className="le-small-btn" disabled={!item[f.key]} onClick={() => soundEngine.speak(item[f.key], lang.id)}>
                      <Volume2 size={15} /> Listen
                    </button>
                  </div>
                ) : (
                  <input value={item[f.key]} onChange={(e) => set(f.key, e.target.value)} />
                )}
                {f.hint && <span className="le-hint">{f.hint}</span>}
              </label>
            ))}
          </div>

          <div className="fe-preview" aria-label="Preview">
            <p className="le-kicker">Preview</p>
            <div className="lge-tile" style={{ '--lge-accent': accent }}>
              {item.badge && <img src={item.badge} alt="" className="lge-badge" />}
              <span>
                <strong>{item.name || 'Name'}</strong>
                <span className="lge-native">{item.nativeName}</span>
              </span>
            </div>
            <div className="fe-card is-back">
              <span className="fe-tag">Greeting</span>
              <strong className="fe-word">{item.greeting || '…'}</strong>
              {item.motto && <span className="fe-example">{item.motto}</span>}
            </div>
          </div>
        </div>

        {error && <p className="le-banner is-error fe-error">{error}</p>}

        <footer className="fe-foot">
          <span className="le-hint">Changes reach the site after it rebuilds, in about 2–3 minutes.</span>
          <div className="fe-foot-right">
            <button type="button" className="le-btn le-btn-ghost" onClick={close} disabled={busy}>Cancel</button>
            <button type="button" className="le-btn le-btn-primary" onClick={save} disabled={busy}>
              {busy ? <Loader2 className="le-spin" size={15} /> : <Save size={15} />} Save
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
