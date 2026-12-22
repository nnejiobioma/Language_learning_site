'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Flame,
  GraduationCap,
  Heart,
  Layers,
  Lock,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES, LESSON_SOURCES } from '../data/languages';
import { applySavedLessons, useCanEditLessons, useSavedLessonOverrides } from '../lib/lessonEditing';
import LessonEditor from './LessonEditor';
import { soundEngine } from '../lib/audio';
import { learnPath } from '../lib/learnTabs';
import { splitCourseTitle, groupUnitsByLevel, levelCode } from '../lib/courseText';
import TutoringCard from './TutoringCard';
import LanguageEditor from './LanguageEditor';
import './lessonPath.css';

const getUnitKey = (u, idx) => u.id || u.unitId || `unit-${idx}`;

const isReviewLesson = (lesson) =>
  lesson.isReview || lesson.id.includes('review') || lesson.title.toLowerCase().includes('review');

// "Nivel A1: Inicial (Principiante)" -> "Inicial (Principiante)"
const levelName = (level) => level.replace(/^[^:]{1,40}:\s*/, '') || level;

function ProgressRing({ percent }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="progress-ring" role="img" aria-label={`${percent}% of the course complete`}>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle className="progress-ring-track" cx="40" cy="40" r={r} />
        <circle
          className="progress-ring-fill"
          cx="40"
          cy="40"
          r={r}
          strokeDasharray={c}
          strokeDashoffset={c - (c * percent) / 100}
        />
      </svg>
      <span className="progress-ring-label">
        <strong>{percent}%</strong>
        <span>done</span>
      </span>
    </div>
  );
}

export default function LessonPath() {
  const { currentLanguage, startLesson, completedLessons, xp, streak, hearts, activeLesson } = useGame();
  const { user, profile } = useAuth();

  // Editors (the site's admin accounts) get Edit / Add lesson buttons.
  const canEdit = useCanEditLessons();
  const savedEdits = useSavedLessonOverrides(canEdit);
  const [editorTarget, setEditorTarget] = useState(null);
  const [editorToast, setEditorToast] = useState('');
  const [editingLanguage, setEditingLanguage] = useState(false);

  const langData = LANGUAGES[currentLanguage] || LANGUAGES.pidgin;
  const units = useMemo(
    () => (canEdit ? applySavedLessons(langData.units || [], currentLanguage, savedEdits, LESSON_SOURCES) : langData.units || []),
    [canEdit, langData, currentLanguage, savedEdits]
  );

  // Where a lesson is stored: from the build, or for a lesson saved since, from the saved copy.
  const lessonPathOf = (lessonId) =>
    LESSON_SOURCES[lessonId]?.path ||
    Object.entries(savedEdits).find(([, o]) => o.file && o.file.id === lessonId)?.[0];

  const openEditor = (unit, lesson, lessonIdx) => {
    const unitIndex = units.indexOf(unit);
    const orders = unit.lessons.map((l, i) => Number(LESSON_SOURCES[l.id]?.order) || i + 1);
    setEditorTarget({
      mode: lesson ? 'edit' : 'new',
      language: currentLanguage,
      languageName: langData.name,
      units: units.map((u) => ({ id: u.id, title: splitCourseTitle(u.title).title })),
      unitId: unit.id,
      unitIndex,
      lesson,
      path: lesson ? lessonPathOf(lesson.id) : null,
      order: lesson ? Number(LESSON_SOURCES[lesson.id]?.order) || lessonIdx + 1 : undefined,
      nextOrder: (orders.length ? Math.max(...orders) : 0) + 1,
    });
  };

  useEffect(() => {
    if (!editorToast) return undefined;
    const t = setTimeout(() => setEditorToast(''), 9000);
    return () => clearTimeout(t);
  }, [editorToast]);

  // Flatten the course into one ordered list so we can find the next lesson.
  const allLessons = useMemo(
    () =>
      units.flatMap((unit, unitIdx) =>
        unit.lessons.map((lesson, lessonIdx) => ({ lesson, unitIdx, lessonIdx }))
      ),
    [units]
  );
  const totalLessons = allLessons.length;
  const doneCount = allLessons.filter(({ lesson }) => completedLessons.includes(lesson.id)).length;
  const nextUp = allLessons.find(({ lesson }) => !completedLessons.includes(lesson.id)) || null;
  const coursePct = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0;

  const levelGroups = useMemo(() => groupUnitsByLevel(units), [units]);
  const groups = levelGroups || [{ level: '', items: units.map((unit, unitIdx) => ({ unit, unitIdx })) }];

  const focusUnitIdx = nextUp ? nextUp.unitIdx : 0;
  const focusGroupIdx = Math.max(0, groups.findIndex((g) => g.items.some((it) => it.unitIdx === focusUnitIdx)));

  // Only the level and unit holding the next lesson start open.
  const initialOpen = () => ({
    units: new Set(units[focusUnitIdx] ? [getUnitKey(units[focusUnitIdx], focusUnitIdx)] : []),
    levels: new Set([focusGroupIdx]),
  });
  const [open, setOpen] = useState(initialOpen);

  useEffect(() => {
    setOpen(initialOpen());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLanguage]);

  const toggle = (kind, key) =>
    setOpen((prev) => {
      const next = new Set(prev[kind]);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return { ...prev, [kind]: next };
    });

  // A lesson is open once every lesson before it is done.
  const isLessonUnlocked = (unitIdx, lessonIdx) => {
    const flatIdx = allLessons.findIndex((l) => l.unitIdx === unitIdx && l.lessonIdx === lessonIdx);
    if (flatIdx <= 0) return true;
    if (completedLessons.includes(allLessons[flatIdx].lesson.id)) return true;
    return completedLessons.includes(allLessons[flatIdx - 1].lesson.id);
  };

  // The profile starts with the placeholder name 'Learner'; don't greet people with it.
  const fullName = [profile?.displayName, user?.displayName].find((n) => n && n.trim() && n.trim() !== 'Learner') || '';
  const firstName = fullName.trim().split(/\s+/)[0];
  const nextUnit = nextUp ? units[nextUp.unitIdx] : null;
  const nextLessonText = nextUp ? splitCourseTitle(nextUp.lesson.title) : null;
  const nextUnitText = nextUnit ? splitCourseTitle(nextUnit.title) : null;
  const nextLevel = nextUnit ? levelCode(nextUnit.level) || nextUnitText.tag : '';

  const proverb = langData.cultureVault?.proverbOfDay;

  return (
    <div className="learn-page">
      {/* Welcome + next lesson */}
      <section className="learn-hero" aria-labelledby="learn-hero-title">
        <div className="learn-hero-top">
          <img src={langData.badge} alt="" className="learn-hero-badge" />
          <div className="learn-hero-greeting">
            <p className="learn-hero-kicker">{langData.name} course</p>
            <h1 id="learn-hero-title" className="learn-hero-title">
              {doneCount === 0 ? 'Welcome' : 'Welcome back'}
              {firstName ? `, ${firstName}` : ''}
            </h1>
          </div>
          <button
            type="button"
            className="greeting-chip"
            onClick={() => soundEngine.speak(langData.greeting, currentLanguage)}
            aria-label={`Listen: ${langData.greeting}`}
          >
            <Volume2 size={16} aria-hidden="true" />
            <span>{langData.greeting}</span>
          </button>
          {canEdit && (
            <button type="button" className="lesson-edit-btn" onClick={() => setEditingLanguage(true)}>
              <Pencil size={13} /> Edit language
            </button>
          )}
        </div>

        <div className="next-card">
          <div className="next-card-main">
            {nextUp ? (
              <>
                <p className="next-card-eyebrow">
                  <span className="next-card-dot" aria-hidden="true" />
                  Up next
                  {nextLevel && <span className="level-chip level-chip-sm">{nextLevel}</span>}
                  <span className="next-card-where">
                    Unit {nextUp.unitIdx + 1} ·{' '}
                    {isReviewLesson(nextUp.lesson) ? 'Checkpoint' : `Lesson ${nextUp.lessonIdx + 1}`}
                  </span>
                </p>
                <h2 className="next-card-title">{nextLessonText.title}</h2>
                <p className="next-card-sub">
                  {nextUnitText.title}
                  {nextLessonText.gloss ? ` · ${nextLessonText.gloss}` : ''}
                </p>
                <div className="next-card-actions">
                  <button
                    type="button"
                    className="next-card-btn"
                    onClick={() => startLesson(nextUp.lesson)}
                  >
                    <Play size={16} fill="currentColor" aria-hidden="true" />
                    {doneCount === 0 ? 'Start first lesson' : 'Continue'}
                  </button>
                  <span className="next-card-meta">
                    {nextUp.lesson.questions?.length || 10} questions · +{nextUp.lesson.xp || 20} XP
                  </span>
                </div>
              </>
            ) : (
              <>
                <p className="next-card-eyebrow">Course complete</p>
                <h2 className="next-card-title">You've finished every {langData.name} lesson</h2>
                <p className="next-card-sub">Redo any lesson below, or test yourself in Exams.</p>
                <div className="next-card-actions">
                  <Link href={learnPath('cbt')} className="next-card-btn">
                    <GraduationCap size={16} aria-hidden="true" /> Go to Exams
                  </Link>
                </div>
              </>
            )}
          </div>
          <ProgressRing percent={coursePct} />
        </div>

        <dl className="stat-row">
          <div className="stat-tile">
            <dt><Flame size={16} className="stat-icon is-streak" aria-hidden="true" /> Streak</dt>
            <dd>{streak || 0}</dd>
          </div>
          <div className="stat-tile">
            <dt><Star size={16} className="stat-icon is-xp" aria-hidden="true" /> Total XP</dt>
            <dd>{xp || 0}</dd>
          </div>
          <div className="stat-tile">
            <dt><Heart size={16} className="stat-icon is-heart" aria-hidden="true" /> Hearts</dt>
            <dd>{hearts ?? 5}<span className="stat-of">/5</span></dd>
          </div>
          <div className="stat-tile">
            <dt><BookOpen size={16} className="stat-icon is-lessons" aria-hidden="true" /> Lessons</dt>
            <dd>{doneCount}<span className="stat-of">/{totalLessons}</span></dd>
          </div>
        </dl>
      </section>

      <div className="learn-layout">
        {/* Course map */}
        <section className="course-map" aria-labelledby="course-map-title">
          <div className="course-map-head">
            <h2 id="course-map-title">Course map</h2>
            <span className="course-map-count">
              {units.length} units · {totalLessons} lessons
            </span>
          </div>

          {groups.map((group, groupIdx) => {
            const groupLessons = group.items.flatMap(({ unit }) => unit.lessons);
            const groupDone = groupLessons.filter((l) => completedLessons.includes(l.id)).length;
            const groupPct = groupLessons.length ? Math.round((groupDone / groupLessons.length) * 100) : 0;
            const isGrouped = Boolean(levelGroups);
            const isGroupOpen = !isGrouped || open.levels.has(groupIdx);
            const groupPanelId = `level-panel-${groupIdx}`;
            const code = levelCode(group.level) || String(groupIdx + 1);

            return (
              <div
                key={`${group.level}-${groupIdx}`}
                className={`level-block ${isGroupOpen ? 'is-open' : ''} ${groupIdx === focusGroupIdx ? 'is-current' : ''}`}
              >
                {isGrouped && (
                  <button
                    type="button"
                    className="level-header"
                    aria-expanded={isGroupOpen}
                    aria-controls={groupPanelId}
                    onClick={() => toggle('levels', groupIdx)}
                  >
                    <span className={`level-chip ${groupDone === groupLessons.length && groupLessons.length ? 'is-complete' : ''}`}>
                      {code}
                    </span>
                    <span className="level-header-text">
                      <span className="level-header-title">{levelName(group.level)}</span>
                      <span className="level-header-meta">
                        {group.items.length} {group.items.length === 1 ? 'unit' : 'units'} · {groupDone} of {groupLessons.length} lessons done
                      </span>
                    </span>
                    <span className="mini-track" aria-hidden="true">
                      <span className="mini-fill" style={{ width: `${groupPct}%` }} />
                    </span>
                    <ChevronDown size={18} className="chevron" aria-hidden="true" />
                  </button>
                )}

                {isGroupOpen && (
                  <div className="unit-stack" id={isGrouped ? groupPanelId : undefined}>
                    {group.items.map(({ unit, unitIdx }) => {
                      const unitKey = getUnitKey(unit, unitIdx);
                      const isOpen = open.units.has(unitKey);
                      const doneInUnit = unit.lessons.filter((l) => completedLessons.includes(l.id)).length;
                      const unitPct = unit.lessons.length ? Math.round((doneInUnit / unit.lessons.length) * 100) : 0;
                      const isUnitComplete = doneInUnit === unit.lessons.length && unit.lessons.length > 0;
                      const isUnitLocked = !isUnitComplete && !isLessonUnlocked(unitIdx, 0);
                      const isCurrent = unitIdx === focusUnitIdx && !!nextUp;
                      const { title, gloss, tag } = splitCourseTitle(unit.title);
                      const panelId = `unit-panel-${unitKey}`;

                      return (
                        <div
                          key={unitKey}
                          className={`unit-card ${isOpen ? 'is-open' : ''} ${isCurrent ? 'is-current' : ''} ${isUnitLocked ? 'is-locked' : ''} ${isUnitComplete ? 'is-complete' : ''}`}
                        >
                          <button
                            type="button"
                            className="unit-card-header"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => toggle('units', unitKey)}
                          >
                            <span className="unit-badge" aria-hidden="true">
                              {isUnitComplete ? (
                                <Check size={18} strokeWidth={3} />
                              ) : isUnitLocked ? (
                                <Lock size={15} />
                              ) : (
                                unitIdx + 1
                              )}
                            </span>
                            <span className="unit-card-text">
                              <span className="unit-card-eyebrow">
                                Unit {unitIdx + 1}
                                {!isGrouped && tag && <span className="level-chip level-chip-sm">{tag}</span>}
                                {isCurrent && <span className="current-pill">In progress</span>}
                              </span>
                              <span className="unit-card-title">{title}</span>
                              {(gloss || unit.subtitle) && (
                                <span className="unit-card-desc">{gloss || unit.subtitle}</span>
                              )}
                            </span>
                            <span
                              className="unit-card-progress"
                              aria-label={`${doneInUnit} of ${unit.lessons.length} lessons done`}
                            >
                              <span className="mini-track">
                                <span className="mini-fill" style={{ width: `${unitPct}%` }} />
                              </span>
                              <span className="unit-card-count">
                                {doneInUnit}/{unit.lessons.length}
                              </span>
                            </span>
                            <ChevronDown size={18} className="chevron" aria-hidden="true" />
                          </button>

                          {isOpen && (
                            <div className="unit-card-body" id={panelId}>
                              {gloss && unit.subtitle && <p className="unit-card-summary">{unit.subtitle}</p>}
                              <ol className="lesson-list">
                                {unit.lessons.map((lesson, lessonIdx) => {
                                  const isCompleted = completedLessons.includes(lesson.id);
                                  const isReview = isReviewLesson(lesson);
                                  const isUnlocked = isLessonUnlocked(unitIdx, lessonIdx);
                                  const isNext = nextUp && nextUp.lesson.id === lesson.id;
                                  const state = isCompleted ? 'is-done' : isUnlocked ? 'is-open' : 'is-locked';
                                  const lt = splitCourseTitle(lesson.title);

                                  return (
                                    <li
                                      key={lesson.id}
                                      className={`lesson-item ${state} ${isNext ? 'is-next' : ''} ${isReview ? 'is-review' : ''}`}
                                    >
                                      <span className="lesson-dot" aria-hidden="true">
                                        {isCompleted ? (
                                          <Check size={15} strokeWidth={3} />
                                        ) : isReview ? (
                                          <Award size={15} />
                                        ) : isUnlocked ? (
                                          <Play size={13} fill="currentColor" />
                                        ) : (
                                          <Lock size={13} />
                                        )}
                                      </span>
                                      <span className="lesson-item-text">
                                        <span className="lesson-item-eyebrow">
                                          {isReview ? 'Checkpoint' : `Lesson ${lessonIdx + 1}`} · +{lesson.xp || 20} XP
                                          {isCompleted && <span className="done-pill">Done</span>}
                                          {lesson._justSaved && <span className="lesson-saved-pill">Just saved</span>}
                                        </span>
                                        <span className="lesson-item-title">{lt.title}</span>
                                        {lt.gloss && <span className="lesson-item-gloss">{lt.gloss}</span>}
                                        {lesson.description && (
                                          <span className="lesson-item-desc">{lesson.description}</span>
                                        )}
                                      </span>
                                      {canEdit && (
                                        <button
                                          type="button"
                                          className="lesson-edit-btn"
                                          onClick={() => openEditor(unit, lesson, lessonIdx)}
                                          aria-label={`Edit ${lt.title}`}
                                        >
                                          <Pencil size={13} /> Edit
                                        </button>
                                      )}
                                      {isUnlocked ? (
                                        <button
                                          type="button"
                                          id={`lesson-node-${lesson.id}`}
                                          className={`lesson-btn ${isNext ? 'is-primary' : ''}`}
                                          onClick={() => startLesson(lesson)}
                                          aria-label={`${isCompleted ? 'Redo' : 'Start'} ${lt.title}`}
                                        >
                                          {isCompleted ? 'Redo' : 'Start'}
                                        </button>
                                      ) : (
                                        <span className="lesson-locked">Locked</span>
                                      )}
                                    </li>
                                  );
                                })}
                              </ol>
                              {canEdit && (
                                <button type="button" className="unit-add-lesson" onClick={() => openEditor(unit, null)}>
                                  <Plus size={14} /> Add lesson to this unit
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Sidebar */}
        <aside className="learn-sidebar" aria-label="More ways to practise">
          <div className="sidebar-widget practice-card">
            <div className="widget-header">
              <Layers size={18} className="practice-icon" aria-hidden="true" />
              <h3>Practice</h3>
            </div>
            <Link href={learnPath('flashcards')} className="practice-link">
              <span className="practice-link-icon is-cards" aria-hidden="true"><Layers size={18} /></span>
              <span className="practice-link-text">
                <strong>Flashcards</strong>
                <span>Review words for each unit</span>
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
            <Link href={learnPath('cbt')} className="practice-link">
              <span className="practice-link-icon is-exams" aria-hidden="true"><GraduationCap size={18} /></span>
              <span className="practice-link-text">
                <strong>Practice exams</strong>
                <span>Timed tests by level</span>
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {proverb && (
            <div className="sidebar-widget proverb-card">
              <div className="widget-header">
                <Sparkles size={18} className="proverb-icon" aria-hidden="true" />
                <h3>Saying of the day</h3>
              </div>
              <blockquote className="proverb-quote">“{proverb.proverb}”</blockquote>
              <p className="proverb-meaning">{proverb.translation}</p>
              <Link href={learnPath('culture')} className="proverb-link">
                More in Culture <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}

          <TutoringCard />
        </aside>
      </div>
      {editorTarget && (
        <LessonEditor
          target={editorTarget}
          hidden={Boolean(activeLesson?._preview)}
          onClose={() => setEditorTarget(null)}
          onTry={(lesson) => startLesson(lesson)}
          onSaved={(message) => {
            setEditorTarget(null);
            setEditorToast(`${message} Everyone else sees it in about 2–3 minutes, once the site has rebuilt.`);
          }}
        />
      )}
      {editingLanguage && (
        <LanguageEditor
          lang={langData}
          onClose={() => setEditingLanguage(false)}
          onSaved={(message) => {
            setEditingLanguage(false);
            setEditorToast(message);
          }}
        />
      )}
      {editorToast && (
        <div className="editor-toast" role="status">
          <span>{editorToast}</span>
          <button type="button" onClick={() => setEditorToast('')} aria-label="Dismiss">✕</button>
        </div>
      )}
    </div>
  );
}
