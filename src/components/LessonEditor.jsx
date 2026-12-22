'use client';

// The in-app lesson editor, for the site's editors only (see
// src/lib/lessonEditing.js). Opened from the Learn page with "Edit" on a lesson
// or "Add lesson" on a unit. Left: the form. Right: the questions as learners
// see them, with anything that would stop the lesson working marked in red.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, ArrowDown, ArrowUp, Check, ChevronDown, ChevronRight, Copy,
  Loader2, Play, Plus, Save, Trash2, Volume2, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { soundEngine } from '../lib/audio';
import {
  NO_SPACES, QUESTION_TYPES, TYPE_LABEL, blankQuestion, cleanLesson, deleteLessonFile,
  lessonProblems, newId, newLessonPath, questionProblems, readLessonFile,
  rememberSavedLesson, saveLessonFile,
} from '../lib/lessonEditing';
import './lessonEditor.css';

const joinWords = (words, lang) => words.join(NO_SPACES.has(lang) ? '' : ' ');

// Build-the-sentence questions are edited as two lines of text.
function withScrambleText(q) {
  if (q.type !== 'scramble') return q;
  const correct = q.correctTokens || [];
  const pool = [...(q.tokens || [])];
  correct.forEach((w) => {
    const i = pool.indexOf(w);
    if (i !== -1) pool.splice(i, 1);
  });
  return { ...q, _sentenceText: correct.join(' '), _extraText: pool.join(' ') };
}

function withoutEditorFields(lesson) {
  return {
    ...lesson,
    questions: lesson.questions.map(({ _sentenceText, _extraText, ...q }) => q),
  };
}

function questionSummary(q, lang) {
  if (q.type === 'fill_blank') return q.sentence || q.prompt;
  if (q.type === 'audio_listen') return q.phrase || q.prompt;
  if (q.type === 'scramble') return joinWords(q.correctTokens || [], lang) || q.prompt;
  return q.prompt;
}

/* ---------------------------------------------------------------- fields */

function Field({ label, hint, children }) {
  return (
    <label className="le-field">
      <span className="le-label">{label}</span>
      {children}
      {hint && <span className="le-hint">{hint}</span>}
    </label>
  );
}

function AnswerList({ options, correct, onChange, label = 'Answers', addLabel = 'Add answer' }) {
  const rows = options.length ? options : [''];
  const setRow = (i, value) => {
    const next = rows.map((o, j) => (j === i ? value : o));
    // Renaming the ticked answer keeps it ticked; typing in an empty row never ticks it.
    onChange(next, correct !== '' && correct === rows[i] ? value : correct);
  };
  const removeRow = (i) => {
    const next = rows.filter((_, j) => j !== i);
    onChange(next, correct !== '' && correct === rows[i] && !next.includes(correct) ? '' : correct);
  };
  return (
    <div className="le-field">
      <span className="le-label">{label}</span>
      <span className="le-hint">Tick the correct one. Learners see them in a random order.</span>
      <ul className="le-answers">
        {rows.map((o, i) => {
          const isRight = o !== '' && o === correct;
          return (
            <li key={i} className={isRight ? 'is-right' : ''}>
              <button
                type="button"
                className="le-tick"
                aria-pressed={isRight}
                aria-label={isRight ? 'Correct answer' : 'Mark as the correct answer'}
                title={isRight ? 'Correct answer' : 'Mark as the correct answer'}
                onClick={() => o !== '' && onChange(rows, o)}
              >
                <Check size={14} strokeWidth={3} />
              </button>
              <input value={o} onChange={(e) => setRow(i, e.target.value)} placeholder={`Answer ${i + 1}`} />
              <button type="button" className="le-icon-btn" onClick={() => removeRow(i)} aria-label="Remove this answer">
                <X size={15} />
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="le-link-btn" onClick={() => onChange([...rows, ''], correct)}>
        <Plus size={14} /> {addLabel}
      </button>
    </div>
  );
}

function QuestionFields({ q, lang, onChange }) {
  const set = (patch) => onChange({ ...q, ...patch });
  const choices = (label, addLabel) => (
    <AnswerList
      label={label}
      addLabel={addLabel}
      options={q.options || []}
      correct={q.correctAnswer || ''}
      onChange={(options, correctAnswer) => set({ options, correctAnswer })}
    />
  );
  const explanation = (
    <Field label="Explanation (shown after answering)" hint="One or two sentences on why the answer is right.">
      <textarea rows={2} value={q.explanation || ''} onChange={(e) => set({ explanation: e.target.value })} />
    </Field>
  );

  if (q.type === 'fill_blank') {
    return (
      <>
        <Field label="Instruction (optional)">
          <input value={q.prompt || ''} onChange={(e) => set({ prompt: e.target.value })} />
        </Field>
        <Field label="Sentence" hint="Write ___ (three underscores) where the missing word goes.">
          <div className="le-inline">
            <input value={q.sentence || ''} onChange={(e) => set({ sentence: e.target.value })} placeholder="Hola, me ___ Mateo." />
            <button
              type="button"
              className="le-small-btn"
              onClick={() => set({ sentence: `${(q.sentence || '').trimEnd()} ___ `.trimStart() })}
            >
              Add ___
            </button>
          </div>
        </Field>
        {choices('Words to choose from', 'Add word')}
        {explanation}
      </>
    );
  }

  if (q.type === 'audio_listen') {
    return (
      <>
        <Field label="Question">
          <input value={q.prompt || ''} onChange={(e) => set({ prompt: e.target.value })} placeholder="What did you hear?" />
        </Field>
        <Field label="Sentence read aloud" hint="The site reads this aloud in the course language.">
          <div className="le-inline">
            <input value={q.phrase || ''} onChange={(e) => set({ phrase: e.target.value })} />
            <button
              type="button"
              className="le-small-btn"
              disabled={!q.phrase}
              onClick={() => soundEngine.speak(q.phrase, lang)}
              aria-label="Listen"
            >
              <Volume2 size={15} /> Listen
            </button>
          </div>
        </Field>
        {choices('Answers')}
        {explanation}
      </>
    );
  }

  if (q.type === 'scramble') {
    const update = (sentenceText, extraText) => {
      const words = (t) => t.split(/\s+/).filter(Boolean);
      const correctTokens = words(sentenceText);
      const patch = { _sentenceText: sentenceText, _extraText: extraText, correctTokens, tokens: [...correctTokens, ...words(extraText)] };
      if (typeof q.correctAnswer === 'string') patch.correctAnswer = joinWords(correctTokens, lang);
      set(patch);
    };
    return (
      <>
        <Field label="Instruction" hint="For example: Translate: I am a student.">
          <input value={q.prompt || ''} onChange={(e) => set({ prompt: e.target.value })} />
        </Field>
        <Field
          label="Correct sentence"
          hint={NO_SPACES.has(lang)
            ? 'Put a space between the word tiles; learners see them joined without spaces.'
            : 'Each word becomes a tile. Learners put the tiles in this order.'}
        >
          <input value={q._sentenceText ?? ''} onChange={(e) => update(e.target.value, q._extraText ?? '')} />
        </Field>
        <Field label="Extra words (optional)" hint="One or two wrong words, separated by spaces, to make it harder.">
          <input value={q._extraText ?? ''} onChange={(e) => update(q._sentenceText ?? '', e.target.value)} />
        </Field>
        {explanation}
      </>
    );
  }

  if (q.type === 'matching') {
    const pairs = q.pairs || [];
    const setPair = (i, side, value) => set({ pairs: pairs.map((p, j) => (j === i ? { ...p, [side]: value } : p)) });
    return (
      <>
        <Field label="Instruction">
          <input value={q.prompt || ''} onChange={(e) => set({ prompt: e.target.value })} />
        </Field>
        <div className="le-field">
          <span className="le-label">Pairs</span>
          <span className="le-hint">Usually 4. Each side is shuffled for learners.</span>
          <ul className="le-pairs">
            {pairs.map((p, i) => (
              <li key={i}>
                <input value={p.native || ''} onChange={(e) => setPair(i, 'native', e.target.value)} placeholder="Word or phrase" />
                <span aria-hidden="true">↔</span>
                <input value={p.english || ''} onChange={(e) => setPair(i, 'english', e.target.value)} placeholder="Its match" />
                <button type="button" className="le-icon-btn" onClick={() => set({ pairs: pairs.filter((_, j) => j !== i) })} aria-label="Remove this pair">
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="le-link-btn" onClick={() => set({ pairs: [...pairs, { native: '', english: '' }] })}>
            <Plus size={14} /> Add pair
          </button>
        </div>
        {explanation}
      </>
    );
  }

  return (
    <>
      <Field label="Question">
        <textarea rows={2} value={q.prompt || ''} onChange={(e) => set({ prompt: e.target.value })} />
      </Field>
      {choices('Answers')}
      {explanation}
    </>
  );
}

/* --------------------------------------------------------------- preview */

function PreviewQuestion({ q, n, lang }) {
  const { errors, warnings } = questionProblems(q);
  const options = (q.options || []).filter((o) => o && o.trim());
  const chips = (list, correct) => (
    <div className="le-chips">
      {list.map((o, i) => (
        <span key={i} className={`le-chip ${o === correct ? 'is-right' : ''}`}>
          {o === correct && <Check size={13} strokeWidth={3} />} {o}
        </span>
      ))}
    </div>
  );
  let body = null;
  if (q.type === 'fill_blank') {
    const parts = String(q.sentence || '').split('___');
    body = (
      <>
        <p className="le-pv-sentence">
          {parts.length > 1 ? (
            <>
              {parts[0]}
              <span className="le-pv-blank">{q.correctAnswer || '?'}</span>
              {parts.slice(1).join('___')}
            </>
          ) : (q.sentence || '—')}
        </p>
        {chips(options, q.correctAnswer)}
      </>
    );
  } else if (q.type === 'audio_listen') {
    body = (
      <>
        <p className="le-pv-hear"><Volume2 size={15} /> {q.phrase || '—'}</p>
        {chips(options, q.correctAnswer)}
      </>
    );
  } else if (q.type === 'scramble') {
    body = (
      <>
        <p className="le-pv-sentence"><strong>{joinWords(q.correctTokens || [], lang) || '—'}</strong></p>
        {chips(q.tokens || [], null)}
      </>
    );
  } else if (q.type === 'matching') {
    body = (
      <table className="le-pv-pairs">
        <tbody>
          {(q.pairs || []).map((p, i) => (
            <tr key={i}><td>{p.native || '—'}</td><td aria-hidden="true">↔</td><td>{p.english || '—'}</td></tr>
          ))}
        </tbody>
      </table>
    );
  } else {
    body = chips(options, q.correctAnswer);
  }
  return (
    <div className={`le-pv-q ${errors.length ? 'has-errors' : ''}`} id={`le-pv-${n}`}>
      <div className="le-pv-meta">
        <span className="le-type-pill">{TYPE_LABEL[q.type] || 'Question'}</span>
        <span>Question {n}</span>
      </div>
      {q.prompt && <p className="le-pv-prompt">{q.prompt}</p>}
      {body}
      {q.explanation && <p className="le-pv-expl">💡 {q.explanation}</p>}
      {errors.map((e, i) => <p key={`e${i}`} className="le-pv-error"><AlertTriangle size={14} /> {e}</p>)}
      {warnings.map((w, i) => <p key={`w${i}`} className="le-pv-warn">{w}</p>)}
    </div>
  );
}

/* ---------------------------------------------------------------- editor */

/**
 * target: { mode: 'edit' | 'new', language, languageName, units, unitId,
 *           lesson (the lesson as on the site), path, nextOrder }
 */
export default function LessonEditor({ target, hidden, onClose, onSaved, onTry }) {
  const { user } = useAuth();
  const [draft, setDraft] = useState(null);
  const [loadNote, setLoadNote] = useState('');
  const [openQ, setOpenQ] = useState(new Set());
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
  const [problems, setProblems] = useState([]);
  const [saveError, setSaveError] = useState('');
  const [addMenu, setAddMenu] = useState(false);
  const formRef = useRef(null);
  const lang = target.language;

  // Load the lesson (the latest saved copy) or start a new one.
  useEffect(() => {
    let cancelled = false;
    const start = (file, note = '') => {
      if (cancelled) return;
      setDraft({ ...file, questions: (file.questions || []).map(withScrambleText) });
      setLoadNote(note);
      setOpenQ(target.mode === 'new' ? new Set([0]) : new Set());
    };
    if (target.mode === 'new') {
      start({
        language: lang,
        unit: target.unitId,
        order: target.nextOrder,
        id: newId('lesson'),
        title: '',
        description: '',
        xp: 20,
        questions: [blankQuestion('multiple_choice')],
      });
    } else {
      const fromSite = () => {
        const { _justSaved, ...lesson } = target.lesson;
        return { language: lang, unit: target.unitId, order: target.order, ...lesson };
      };
      readLessonFile(user, target.path)
        .then((file) => start(file))
        .catch(() => start(fromSite(), 'The latest saved copy could not be loaded, so this is the version on the site.'));
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  // Keep the page behind still, and warn before leaving with unsaved changes.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const beforeUnload = (e) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('beforeunload', beforeUnload);
    };
  }, [dirty]);

  const update = (patch) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    setSaveError('');
  };
  const setQuestion = (i, q) => update({ questions: draft.questions.map((x, j) => (j === i ? q : x)) });
  const moveQuestion = (i, by) => {
    const qs = [...draft.questions];
    const j = i + by;
    if (j < 0 || j >= qs.length) return;
    [qs[i], qs[j]] = [qs[j], qs[i]];
    update({ questions: qs });
    setOpenQ((s) => new Set([...s].map((k) => (k === i ? j : k === j ? i : k))));
  };
  const toggleQ = (i) => setOpenQ((s) => {
    const n = new Set(s);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    return n;
  });
  const addQuestion = (type) => {
    update({ questions: [...draft.questions, blankQuestion(type)] });
    setOpenQ((s) => new Set([...s, draft.questions.length]));
    setAddMenu(false);
    setTimeout(() => formRef.current?.querySelector('.le-q:last-of-type')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const close = () => {
    if (dirty && !window.confirm('Leave without saving? Your changes will be lost.')) return;
    onClose();
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !hidden) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const finalLesson = () => cleanLesson(withoutEditorFields(draft));

  const showProblems = (list) => {
    setProblems(list);
    const first = list.find((p) => p.q !== null);
    if (first) {
      setOpenQ((s) => new Set([...s, first.q]));
      setTimeout(() => document.getElementById(`le-q-${first.q}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }
  };

  const save = async () => {
    const lesson = finalLesson();
    const list = lessonProblems(lesson);
    if (list.length) {
      showProblems(list);
      return;
    }
    setProblems([]);
    setBusy('save');
    setSaveError('');
    const path = target.path || newLessonPath(lang, lesson.title);
    try {
      await saveLessonFile(user, path, lesson, `${target.mode === 'new' ? 'Add' : 'Edit'} lesson "${lesson.title}" (in-app editor)`);
      rememberSavedLesson(path, lesson);
      setDirty(false);
      onSaved(target.mode === 'new' ? `“${lesson.title}” was added.` : `“${lesson.title}” was saved.`);
    } catch (e) {
      setSaveError(`Not saved: ${e.message}`);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete “${draft.title}” for everyone? Learners who finished it lose that tick. This can't be undone here.`)) return;
    setBusy('delete');
    try {
      await deleteLessonFile(user, target.path, `Delete lesson "${draft.title}" (in-app editor)`);
      rememberSavedLesson(target.path, null);
      setDirty(false);
      onSaved(`“${draft.title}” was deleted.`);
    } catch (e) {
      setSaveError(`Not deleted: ${e.message}`);
    } finally {
      setBusy('');
    }
  };

  const tryIt = () => {
    const lesson = finalLesson();
    const list = lessonProblems(lesson);
    if (list.length) {
      showProblems(list);
      return;
    }
    const { language: _l, unit: _u, order: _o, ...playable } = lesson;
    onTry({ ...playable, id: `preview-${lesson.id}`, _preview: true });
  };

  const unitOptions = useMemo(
    () => (target.units || []).map((u, i) => ({ id: u.id, label: `Unit ${i + 1} · ${u.title}` })),
    [target.units]
  );

  if (!draft) {
    return (
      <div className="le-overlay" hidden={hidden}>
        <div className="le-loading"><Loader2 className="le-spin" size={22} /> Loading the lesson…</div>
      </div>
    );
  }

  const questionErrors = draft.questions.map((q) => questionProblems(withoutEditorFields({ questions: [q] }).questions[0]).errors.length);

  return (
    <div className="le-overlay" role="dialog" aria-modal="true" aria-labelledby="le-title" hidden={hidden}>
      <header className="le-top">
        <div className="le-top-text">
          <p className="le-kicker">{target.mode === 'new' ? 'New lesson' : 'Edit lesson'} · {target.languageName}</p>
          <h2 id="le-title">{draft.title || 'Untitled lesson'}</h2>
        </div>
        <div className="le-top-actions">
          {dirty && <span className="le-unsaved">Unsaved changes</span>}
          <button type="button" className="le-btn le-btn-ghost" onClick={tryIt} disabled={!!busy}>
            <Play size={15} /> Try it
          </button>
          <button type="button" className="le-btn le-btn-primary" onClick={save} disabled={!!busy}>
            {busy === 'save' ? <Loader2 className="le-spin" size={15} /> : <Save size={15} />} Save
          </button>
          <button type="button" className="le-icon-btn le-close" onClick={close} aria-label="Close the editor">
            <X size={20} />
          </button>
        </div>
      </header>

      {(problems.length > 0 || saveError || loadNote) && (
        <div className="le-banners">
          {loadNote && <p className="le-banner is-info">{loadNote}</p>}
          {saveError && <p className="le-banner is-error">{saveError}</p>}
          {problems.length > 0 && (
            <div className="le-banner is-error">
              <strong>Fix these first:</strong>
              <ul>
                {problems.map((p, i) => (
                  <li key={i}>
                    {p.q !== null ? (
                      <button type="button" className="le-link-btn" onClick={() => showProblems([p, ...problems.filter((x) => x !== p)])}>
                        Question {p.q + 1}
                      </button>
                    ) : null}
                    {p.q !== null ? ': ' : ''}{p.msg}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="le-body">
        <div className="le-form" ref={formRef}>
          <section className="le-card">
            <h3>Lesson</h3>
            <Field label="Title">
              <input value={draft.title || ''} onChange={(e) => update({ title: e.target.value })} placeholder="e.g. Lección 4: En el mercado" />
            </Field>
            <Field label="Short description" hint="Shown under the title on the Learn page.">
              <textarea rows={2} value={draft.description || ''} onChange={(e) => update({ description: e.target.value })} />
            </Field>
            <div className="le-row">
              <Field label="Unit">
                <select value={draft.unit} onChange={(e) => update({ unit: e.target.value })}>
                  {unitOptions.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
                </select>
              </Field>
              <Field label="Lesson number in the unit" hint="2.5 goes between 2 and 3.">
                <input type="number" min="0" step="0.5" value={draft.order ?? ''} onChange={(e) => update({ order: e.target.value })} />
              </Field>
              <Field label="XP">
                <input type="number" min="5" max="100" value={draft.xp ?? 20} onChange={(e) => update({ xp: e.target.value })} />
              </Field>
            </div>
          </section>

          <section className="le-questions">
            <h3>Questions <span className="le-count">{draft.questions.length}</span></h3>
            {draft.questions.map((q, i) => {
              const isOpen = openQ.has(i);
              return (
                <div key={q.id || i} id={`le-q-${i}`} className={`le-q ${isOpen ? 'is-open' : ''}`}>
                  <div className="le-q-head">
                    <button type="button" className="le-q-toggle" onClick={() => toggleQ(i)} aria-expanded={isOpen}>
                      {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      <span className="le-q-num">{i + 1}</span>
                      <span className="le-type-pill">{TYPE_LABEL[q.type] || q.type}</span>
                      <span className="le-q-summary">{questionSummary(q, lang) || 'New question'}</span>
                      {questionErrors[i] > 0 && (
                        <span className="le-q-bad" title="This question has problems"><AlertTriangle size={14} /></span>
                      )}
                    </button>
                    <div className="le-q-tools">
                      <button type="button" className="le-icon-btn" onClick={() => moveQuestion(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={15} /></button>
                      <button type="button" className="le-icon-btn" onClick={() => moveQuestion(i, 1)} disabled={i === draft.questions.length - 1} aria-label="Move down"><ArrowDown size={15} /></button>
                      <button
                        type="button"
                        className="le-icon-btn"
                        aria-label="Duplicate"
                        onClick={() => {
                          const copy = { ...q, id: newId('q') };
                          const qs = [...draft.questions];
                          qs.splice(i + 1, 0, copy);
                          update({ questions: qs });
                        }}
                      >
                        <Copy size={15} />
                      </button>
                      <button
                        type="button"
                        className="le-icon-btn is-danger"
                        aria-label="Delete question"
                        onClick={() => {
                          if (!window.confirm(`Delete question ${i + 1}?`)) return;
                          update({ questions: draft.questions.filter((_, j) => j !== i) });
                          setOpenQ(new Set());
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="le-q-body">
                      <QuestionFields q={q} lang={lang} onChange={(next) => setQuestion(i, next)} />
                    </div>
                  )}
                </div>
              );
            })}

            <div className="le-add">
              <button type="button" className="le-btn le-btn-add" onClick={() => setAddMenu((v) => !v)} aria-expanded={addMenu}>
                <Plus size={16} /> Add question
              </button>
              {addMenu && (
                <div className="le-add-menu" role="menu">
                  {QUESTION_TYPES.map((t) => (
                    <button key={t.type} type="button" role="menuitem" onClick={() => addQuestion(t.type)}>
                      {t.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {target.mode === 'edit' && (
            <section className="le-danger">
              <button type="button" className="le-btn le-btn-danger" onClick={remove} disabled={!!busy}>
                {busy === 'delete' ? <Loader2 className="le-spin" size={15} /> : <Trash2 size={15} />} Delete this lesson
              </button>
            </section>
          )}
        </div>

        <aside className="le-preview" aria-label="Preview">
          <p className="le-kicker">Preview · {draft.questions.length} question{draft.questions.length === 1 ? '' : 's'} · {draft.xp || 20} XP</p>
          <h3 className="le-pv-title">{draft.title || 'Untitled lesson'}</h3>
          {draft.description && <p className="le-pv-desc">{draft.description}</p>}
          {withoutEditorFields(draft).questions.map((q, i) => (
            <PreviewQuestion key={q.id || i} q={q} n={i + 1} lang={lang} />
          ))}
        </aside>
      </div>
    </div>
  );
}
