'use client';

// The in-app editor for the Culture tab, for the site's editors only. The
// proverb of the day, etiquette tips and slang live in the course file
// (src/data/cms/curricula/<language>.json) under cultureVault, so a save reads
// the latest saved course, changes just this item, and saves the course.

import React, { useEffect, useState } from 'react';
import { Loader2, Save, Trash2, Volume2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { soundEngine } from '../lib/audio';
import { readContentFile, rememberSavedCulture, saveContentFile } from '../lib/lessonEditing';
import './lessonEditor.css';

const KINDS = {
  proverb: {
    noun: 'proverb of the day',
    fields: [
      { key: 'proverb', label: 'Proverb', speak: true, required: true },
      { key: 'translation', label: 'Meaning in English', required: true },
      { key: 'context', label: 'Cultural context', area: true },
    ],
  },
  tip: {
    list: 'cultureTips',
    noun: 'tip',
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'description', label: 'What to know', area: true, required: true },
      { key: 'category', label: 'Group', groups: true },
    ],
  },
  slang: {
    list: 'slangs',
    noun: 'expression',
    fields: [
      { key: 'term', label: 'Word or phrase', speak: true, required: true },
      { key: 'meaning', label: 'Meaning in English', required: true },
      { key: 'example', label: 'Example of use', area: true },
      { key: 'category', label: 'Group', groups: true },
    ],
  },
};

/**
 * target: { kind: 'proverb' | 'tip' | 'slang', mode: 'edit' | 'new', language,
 *           languageName, item, index, groups, defaultCategory }
 * onSaved(message)
 */
export default function CultureEditor({ target, onClose, onSaved }) {
  const { user } = useAuth();
  const spec = KINDS[target.kind];
  const isNew = target.mode === 'new';
  const keys = spec.fields.map((f) => f.key);
  const [item, setItem] = useState(() =>
    Object.fromEntries(keys.map((k) => [k, isNew ? (k === 'category' ? target.defaultCategory || '' : '') : target.item?.[k] || '']))
  );
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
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

  const coursePath = `src/data/cms/curricula/${target.language}.json`;

  // Load the latest saved course, apply change(vault), save it.
  const saveCourse = async (change, message) => {
    const course = await readContentFile(user, coursePath);
    const vault = course.cultureVault || {};
    const next = change(vault);
    await saveContentFile(user, coursePath, { ...course, cultureVault: next }, message);
    rememberSavedCulture(target.language, next);
  };

  // The item as it was when the editor opened must still be at its place in
  // the saved list; if someone changed the list meanwhile, stop.
  const findIndex = (list) => {
    const at = target.index;
    const same = (x) => x && keys.every((k) => (x[k] || '') === (target.item?.[k] || ''));
    if (same(list[at])) return at;
    const i = list.findIndex(same);
    if (i === -1) throw new Error('This item changed since the page loaded. Reload the page and try again.');
    return i;
  };

  const label = String(item[keys[0]] || '').trim();

  const save = async () => {
    const clean = Object.fromEntries(keys.map((k) => [k, String(item[k] || '').trim()]));
    const missing = spec.fields.filter((f) => f.required && !clean[f.key]).map((f) => f.label);
    if (missing.length) {
      setError(`Fill in: ${missing.join(', ')}.`);
      return;
    }
    if (clean.category === '') delete clean.category;
    setBusy('save');
    try {
      await saveCourse((vault) => {
        if (target.kind === 'proverb') return { ...vault, proverbOfDay: clean };
        const list = Array.isArray(vault[spec.list]) ? [...vault[spec.list]] : [];
        if (isNew) {
          // After the last item of the same group, or at the end.
          let at = -1;
          list.forEach((x, i) => {
            if ((x.category || '') === (clean.category || '')) at = i;
          });
          list.splice(at === -1 ? list.length : at + 1, 0, clean);
        } else {
          const i = findIndex(list);
          list[i] = { ...list[i], ...clean };
          if (!clean.category) delete list[i].category;
        }
        return { ...vault, [spec.list]: list };
      }, `${isNew ? 'Add' : 'Edit'} ${target.languageName} culture ${spec.noun} "${clean[keys[0]].slice(0, 60)}" (in-app editor)`);
      onSaved(isNew ? `The ${spec.noun} “${clean[keys[0]]}” was added.` : `The ${spec.noun} “${clean[keys[0]]}” was saved.`);
    } catch (e) {
      setError(`Not saved: ${e.message}`);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete the ${spec.noun} “${target.item[keys[0]]}” for everyone?`)) return;
    setBusy('delete');
    try {
      await saveCourse((vault) => {
        const list = Array.isArray(vault[spec.list]) ? [...vault[spec.list]] : [];
        // An empty list would bring back the old built-in one, so keep one.
        if (list.length <= 1) throw new Error(`This is the only ${spec.noun} left. Edit it instead, or add another first.`);
        list.splice(findIndex(list), 1);
        return { ...vault, [spec.list]: list };
      }, `Delete ${target.languageName} culture ${spec.noun} "${String(target.item[keys[0]]).slice(0, 60)}" (in-app editor)`);
      onSaved(`The ${spec.noun} “${target.item[keys[0]]}” was deleted.`);
    } catch (e) {
      setError(`Not deleted: ${e.message}`);
    } finally {
      setBusy('');
    }
  };

  const title = { proverb: 'Proverb of the day', tip: isNew ? 'New tip' : 'Edit tip', slang: isNew ? 'New expression' : 'Edit expression' }[target.kind];

  return (
    <div className="le-overlay fe-overlay" role="dialog" aria-modal="true" aria-labelledby="ce-title" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="fe-dialog">
        <header className="fe-head">
          <div>
            <p className="le-kicker">{title} · {target.languageName}</p>
            <h2 id="ce-title">{label || title}</h2>
          </div>
          <button type="button" className="le-icon-btn le-close" onClick={close} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="fe-body">
          <div className="fe-form">
            {spec.fields.map((f, n) => (
              <label key={f.key} className="le-field">
                <span className="le-label">{f.label}{f.required ? '' : ' (optional)'}</span>
                {f.area ? (
                  <textarea rows={f.key === 'description' || f.key === 'context' ? 4 : 2} value={item[f.key]} onChange={(e) => set(f.key, e.target.value)} />
                ) : f.speak ? (
                  <div className="le-inline">
                    <input value={item[f.key]} onChange={(e) => set(f.key, e.target.value)} autoFocus={n === 0} />
                    <button type="button" className="le-small-btn" disabled={!item[f.key]} onClick={() => soundEngine.speak(item[f.key], target.language)}>
                      <Volume2 size={15} /> Listen
                    </button>
                  </div>
                ) : (
                  <input
                    value={item[f.key]}
                    onChange={(e) => set(f.key, e.target.value)}
                    list={f.groups ? 'ce-groups' : undefined}
                    autoFocus={n === 0}
                  />
                )}
                {f.groups && (
                  <>
                    <datalist id="ce-groups">
                      {(target.groups || []).map((g) => <option key={g} value={g} />)}
                    </datalist>
                    <span className="le-hint">Pick an existing group from the list, or type a new name to start one.</span>
                  </>
                )}
              </label>
            ))}
          </div>

          <div className="fe-preview" aria-label="Preview">
            <p className="le-kicker">Preview</p>
            {target.kind === 'proverb' && (
              <div className="fe-card is-back">
                <span className="fe-tag">Proverb of the day</span>
                <strong className="fe-word">{item.proverb || 'Proverb'}</strong>
                <span className="fe-example"><b>Translation:</b> {item.translation || '…'}</span>
                {item.context && <span className="fe-example"><b>Cultural context:</b> {item.context}</span>}
              </div>
            )}
            {target.kind === 'tip' && (
              <div className="fe-card ce-left">
                <span className="fe-tag">{item.category || 'General Cultural Etiquette'}</span>
                <strong className="ce-title">{item.title || 'Title'}</strong>
                <span className="ce-text">{item.description || 'What to know'}</span>
              </div>
            )}
            {target.kind === 'slang' && (
              <div className="fe-card ce-left">
                <span className="fe-tag">{item.category || 'General Street Slang & Phrases'}</span>
                <strong className="fe-word">{item.term || 'Word or phrase'}</strong>
                <span className="ce-text">{item.meaning || 'Meaning'}</span>
                {item.example && <span className="fe-example"><b>Usage:</b> {item.example}</span>}
              </div>
            )}
          </div>
        </div>

        {error && <p className="le-banner is-error fe-error">{error}</p>}

        <footer className="fe-foot">
          {!isNew && target.kind !== 'proverb' ? (
            <button type="button" className="le-btn le-btn-danger" onClick={remove} disabled={!!busy}>
              {busy === 'delete' ? <Loader2 className="le-spin" size={15} /> : <Trash2 size={15} />} Delete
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
