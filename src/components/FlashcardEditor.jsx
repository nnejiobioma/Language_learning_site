'use client';

// The in-app flashcard editor, for the site's editors only. Flashcards are a
// list in the course file (src/data/cms/curricula/<language>.json), so a save
// reads the latest saved course, changes just this card, and saves the course.

import React, { useEffect, useState } from 'react';
import { Loader2, Save, Trash2, Volume2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { soundEngine } from '../lib/audio';
import { newId, readContentFile, rememberSavedCards, saveContentFile } from '../lib/lessonEditing';
import './lessonEditor.css';

const FIELDS = ['front', 'back', 'phonetic', 'example', 'category'];

/**
 * target: { mode: 'edit' | 'new', language, languageName, card, afterId, categories, defaultCategory }
 * onSaved(message, savedCardId | null)
 */
export default function FlashcardEditor({ target, onClose, onSaved }) {
  const { user } = useAuth();
  const isNew = target.mode === 'new';
  const [card, setCard] = useState(() =>
    isNew
      ? { front: '', back: '', phonetic: '', example: '', category: target.defaultCategory || '' }
      : Object.fromEntries(FIELDS.map((k) => [k, target.card[k] || '']))
  );
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const set = (k, v) => {
    setCard((c) => ({ ...c, [k]: v }));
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

  const coursePath = `src/data/cms/curricula/${target.language}.json`;

  // Load the latest saved course, apply change(list), save it.
  const saveCourse = async (change, message) => {
    const course = await readContentFile(user, coursePath);
    const list = Array.isArray(course.customFlashcards) ? course.customFlashcards : [];
    const next = change(list);
    await saveContentFile(user, coursePath, { ...course, customFlashcards: next }, message);
    rememberSavedCards(target.language, next);
  };

  const save = async () => {
    const clean = Object.fromEntries(FIELDS.map((k) => [k, String(card[k] || '').trim()]));
    if (!clean.front || !clean.back) {
      setError('Fill in both the word and its meaning.');
      return;
    }
    setBusy('save');
    try {
      let savedId = target.card?.id;
      await saveCourse((list) => {
        if (!isNew) {
          let found = false;
          const next = list.map((c) => {
            if (c.id !== target.card.id) return c;
            found = true;
            return { ...c, ...clean };
          });
          if (!found) throw new Error('This card is no longer in the course. Reload the page and try again.');
          return next;
        }
        savedId = newId('card');
        const added = { id: savedId, ...clean };
        // New cards go after the card you were looking at, or at the end of
        // their group.
        let at = list.findIndex((c) => c.id === target.afterId);
        if (at === -1 || list[at].category !== clean.category) {
          at = list.map((c) => c.category).lastIndexOf(clean.category);
        }
        const next = [...list];
        next.splice(at === -1 ? next.length : at + 1, 0, added);
        return next;
      }, `${isNew ? 'Add' : 'Edit'} ${target.languageName} flashcard "${clean.front}" (in-app editor)`);
      setDirty(false);
      onSaved(isNew ? `Card “${clean.front}” was added.` : `Card “${clean.front}” was saved.`, savedId, clean.category);
    } catch (e) {
      setError(`Not saved: ${e.message}`);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete the card “${target.card.front}” for everyone?`)) return;
    setBusy('delete');
    try {
      await saveCourse(
        (list) => list.filter((c) => c.id !== target.card.id),
        `Delete ${target.languageName} flashcard "${target.card.front}" (in-app editor)`
      );
      setDirty(false);
      onSaved(`Card “${target.card.front}” was deleted.`, null);
    } catch (e) {
      setError(`Not deleted: ${e.message}`);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="le-overlay fe-overlay" role="dialog" aria-modal="true" aria-labelledby="fe-title" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="fe-dialog">
        <header className="fe-head">
          <div>
            <p className="le-kicker">{isNew ? 'New card' : 'Edit card'} · {target.languageName}</p>
            <h2 id="fe-title">{card.front || 'New flashcard'}</h2>
          </div>
          <button type="button" className="le-icon-btn le-close" onClick={close} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="fe-body">
          <div className="fe-form">
            <label className="le-field">
              <span className="le-label">Word or phrase</span>
              <div className="le-inline">
                <input value={card.front} onChange={(e) => set('front', e.target.value)} autoFocus />
                <button type="button" className="le-small-btn" disabled={!card.front} onClick={() => soundEngine.speak(card.front, target.language)}>
                  <Volume2 size={15} /> Listen
                </button>
              </div>
            </label>
            <label className="le-field">
              <span className="le-label">Meaning in English</span>
              <input value={card.back} onChange={(e) => set('back', e.target.value)} />
            </label>
            <label className="le-field">
              <span className="le-label">How to say it (optional)</span>
              <input value={card.phonetic} onChange={(e) => set('phonetic', e.target.value)} placeholder="e.g. OH-lah" />
            </label>
            <label className="le-field">
              <span className="le-label">Example sentence (optional)</span>
              <textarea rows={2} value={card.example} onChange={(e) => set('example', e.target.value)} />
            </label>
            <label className="le-field">
              <span className="le-label">Group</span>
              <input list="fe-groups" value={card.category} onChange={(e) => set('category', e.target.value)} />
              <datalist id="fe-groups">
                {target.categories.map((c) => <option key={c} value={c} />)}
              </datalist>
              <span className="le-hint">Pick an existing group from the list, or type a new name to start one.</span>
            </label>
          </div>

          <div className="fe-preview" aria-label="Preview">
            <p className="le-kicker">Preview</p>
            <div className="fe-card">
              <span className="fe-tag">{card.category || 'Group'}</span>
              <strong className="fe-word">{card.front || 'Word'}</strong>
              {card.phonetic && <span className="fe-phon">/{card.phonetic}/</span>}
            </div>
            <div className="fe-card is-back">
              <span className="fe-tag">Meaning</span>
              <strong className="fe-word">{card.back || 'Meaning'}</strong>
              {card.example && <span className="fe-example">{card.example}</span>}
            </div>
          </div>
        </div>

        {error && <p className="le-banner is-error fe-error">{error}</p>}

        <footer className="fe-foot">
          {!isNew ? (
            <button type="button" className="le-btn le-btn-danger" onClick={remove} disabled={!!busy}>
              {busy === 'delete' ? <Loader2 className="le-spin" size={15} /> : <Trash2 size={15} />} Delete card
            </button>
          ) : <span />}
          <div className="fe-foot-right">
            <button type="button" className="le-btn le-btn-ghost" onClick={close} disabled={!!busy}>Cancel</button>
            <button type="button" className="le-btn le-btn-primary" onClick={save} disabled={!!busy}>
              {busy === 'save' ? <Loader2 className="le-spin" size={15} /> : <Save size={15} />} Save
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
