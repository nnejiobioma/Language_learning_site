'use client';

import React, { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { LANGUAGES } from '../data/languages';
import { Award, Check, ChevronDown, ChevronRight, Flame, Lock, Play, Sparkles, Volume2 } from 'lucide-react';
import { soundEngine } from '../lib/audio';
import Link from 'next/link';
import TutoringCard from './TutoringCard';
import { learnPath } from '../lib/learnTabs';
import './lessonPath.css';

export default function LessonPath() {
  const { 
    currentLanguage, 
    startLesson, 
    completedLessons, 
    xp
  } = useGame();

  const langData = LANGUAGES[currentLanguage] || LANGUAGES.pidgin;

  const getUnitKey = (u, idx) => u.id || u.unitId || `unit-${idx}`;

  // Only the unit holding the next lesson starts open.
  const firstOpenUnitKey = () => {
    const units = langData.units || [];
    const idx = units.findIndex((u) => u.lessons.some((l) => !completedLessons.includes(l.id)));
    const unitIdx = idx === -1 ? 0 : idx;
    return units[unitIdx] ? getUnitKey(units[unitIdx], unitIdx) : null;
  };
  const [openUnitIds, setOpenUnitIds] = useState(() => new Set([firstOpenUnitKey()].filter(Boolean)));

  // Reset when the language changes
  useEffect(() => {
    setOpenUnitIds(new Set([firstOpenUnitKey()].filter(Boolean)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLanguage]);

  const toggleUnit = (unitId) => {
    setOpenUnitIds(prev => {
      const next = new Set(prev);
      if (next.has(unitId)) {
        next.delete(unitId);
      } else {
        next.add(unitId);
      }
      return next;
    });
  };

  const handleSpeak = (text) => {
    soundEngine.speak(text, currentLanguage);
  };

  // Flatten the course into one ordered list so we can find the next lesson.
  const allLessons = langData.units.flatMap((unit, unitIdx) =>
    unit.lessons.map((lesson, lessonIdx) => ({ lesson, unitIdx, lessonIdx }))
  );
  const totalLessons = allLessons.length;
  const doneCount = allLessons.filter(({ lesson }) => completedLessons.includes(lesson.id)).length;
  const nextUp = allLessons.find(({ lesson }) => !completedLessons.includes(lesson.id)) || null;
  const coursePct = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0;

  const isReviewLesson = (lesson) =>
    lesson.isReview || lesson.id.includes('review') || lesson.title.toLowerCase().includes('review');

  // A lesson is open once every lesson before it is done.
  const isLessonUnlocked = (unitIdx, lessonIdx) => {
    const flatIdx = allLessons.findIndex((l) => l.unitIdx === unitIdx && l.lessonIdx === lessonIdx);
    if (flatIdx <= 0) return true;
    if (completedLessons.includes(allLessons[flatIdx].lesson.id)) return true;
    return completedLessons.includes(allLessons[flatIdx - 1].lesson.id);
  };

  return (
    <div className="curriculum-container">
      <section className="course-header">
        <img src={langData.badge} alt="" className="course-header-badge" />
        <div className="course-header-text">
          <h1 className="course-header-title">{langData.name}</h1>
          <p className="course-header-motto">{langData.motto}</p>
        </div>
        <button
          type="button"
          className="course-greeting-btn"
          onClick={() => handleSpeak(langData.greeting)}
          aria-label={`Listen: ${langData.greeting}`}
        >
          <Volume2 size={16} />
          <span>{langData.greeting}</span>
        </button>
      </section>

      <div className="curriculum-layout">
        <div className="units-roadmap-flow">
          <section className="continue-card">
            <div className="continue-card-text">
              {nextUp ? (
                <>
                  <span className="continue-eyebrow">
                    Up next · Unit {nextUp.unitIdx + 1}, {isReviewLesson(nextUp.lesson) ? 'Checkpoint' : `Lesson ${nextUp.lessonIdx + 1}`}
                  </span>
                  <h2 className="continue-title">{nextUp.lesson.title}</h2>
                </>
              ) : (
                <>
                  <span className="continue-eyebrow">Course complete</span>
                  <h2 className="continue-title">You've finished every {langData.name} lesson</h2>
                </>
              )}
              <div className="continue-progress">
                <div className="continue-progress-track">
                  <div className="continue-progress-fill" style={{ width: `${coursePct}%` }} />
                </div>
                <span className="continue-progress-label">{doneCount} of {totalLessons} lessons</span>
              </div>
            </div>
            {nextUp && (
              <button
                type="button"
                className="continue-btn"
                onClick={() => startLesson(nextUp.lesson)}
              >
                {doneCount === 0 ? 'Start' : 'Continue'} <ChevronRight size={18} />
              </button>
            )}
          </section>

          <div className="unit-list">
            {langData.units.map((unit, unitIdx) => {
              const unitKey = getUnitKey(unit, unitIdx);
              const isOpen = openUnitIds.has(unitKey);
              const completedInUnit = unit.lessons.filter((l) => completedLessons.includes(l.id)).length;
              const unitPct = unit.lessons.length ? Math.round((completedInUnit / unit.lessons.length) * 100) : 0;
              const isUnitComplete = completedInUnit === unit.lessons.length && unit.lessons.length > 0;
              const panelId = `unit-panel-${unitKey}`;

              return (
                <div key={unitKey} className={`unit-row ${isOpen ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    className="unit-row-header"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleUnit(unitKey)}
                  >
                    <span className={`unit-number ${isUnitComplete ? 'is-complete' : ''}`}>
                      {isUnitComplete ? <Check size={16} strokeWidth={3} /> : unitIdx + 1}
                    </span>
                    <span className="unit-row-text">
                      <span className="unit-row-title">{unit.title}</span>
                      <span className="unit-row-desc">{unit.subtitle}</span>
                    </span>
                    <span className="unit-row-progress" aria-label={`${completedInUnit} of ${unit.lessons.length} lessons done`}>
                      <span className="unit-row-track">
                        <span className="unit-row-fill" style={{ width: `${unitPct}%` }} />
                      </span>
                      <span className="unit-row-count">{completedInUnit}/{unit.lessons.length}</span>
                    </span>
                    <ChevronDown size={18} className="unit-row-chevron" aria-hidden="true" />
                  </button>

                  {isOpen && (
                    <ol className="lesson-list" id={panelId}>
                      {unit.lessons.map((lesson, lessonIdx) => {
                        const isCompleted = completedLessons.includes(lesson.id);
                        const isReview = isReviewLesson(lesson);
                        const isUnlocked = isLessonUnlocked(unitIdx, lessonIdx);
                        const isNext = nextUp && nextUp.lesson.id === lesson.id;
                        const state = isCompleted ? 'is-done' : isUnlocked ? 'is-open' : 'is-locked';

                        return (
                          <li key={lesson.id} className={`lesson-row ${state} ${isNext ? 'is-next' : ''} ${isReview ? 'is-review' : ''}`}>
                            <span className="lesson-status" aria-hidden="true">
                              {isCompleted ? (
                                <Check size={16} strokeWidth={3} />
                              ) : isReview ? (
                                <Award size={16} />
                              ) : isUnlocked ? (
                                <Play size={14} fill="currentColor" />
                              ) : (
                                <Lock size={14} />
                              )}
                            </span>
                            <span className="lesson-row-text">
                              <span className="lesson-row-eyebrow">
                                {isReview ? 'Checkpoint' : `Lesson ${lessonIdx + 1}`} · +{lesson.xp} XP
                              </span>
                              <span className="lesson-row-title">{lesson.title}</span>
                              <span className="lesson-row-desc">{lesson.description}</span>
                            </span>
                            {isUnlocked ? (
                              <button
                                type="button"
                                id={`lesson-node-${lesson.id}`}
                                className={`node-start-label-btn ${isNext ? 'is-primary' : ''}`}
                                onClick={() => startLesson(lesson)}
                              >
                                {isCompleted ? 'Redo' : 'Start'}
                              </button>
                            ) : (
                              <span className="lesson-locked-label">Locked</span>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <aside className="curriculum-sidebar">
          {/* Daily Quest Card */}
          <div className="sidebar-widget quest-widget">
            <div className="widget-header">
              <Flame size={18} className="flame-accent" />
              <h3>Today's Quests</h3>
            </div>
            <div className="quest-list">
              <div className="quest-item">
                <div className="quest-info">
                  <span className="quest-title">Earn 50 XP</span>
                  <div className="quest-progress-bar">
                    <div 
                      className="quest-fill" 
                      style={{ width: `${Math.min(100, xp % 100)}%` }} 
                    />
                  </div>
                </div>
                <span className="quest-reward">🌟 +10 Bonus</span>
              </div>

              <div className="quest-item">
                <div className="quest-info">
                  <span className="quest-title">Complete 1 Lesson</span>
                  <div className="quest-progress-bar">
                    <div 
                      className="quest-fill" 
                      style={{ width: `${completedLessons.length > 0 ? 100 : 0}%` }} 
                    />
                  </div>
                </div>
                <span className="quest-reward">🔥 Maintain Streak</span>
              </div>
            </div>
          </div>

          <TutoringCard />

          {/* Culture Snack Widget */}
          <div className="sidebar-widget culture-snack-widget">
            <div className="widget-header">
              <Sparkles size={18} className="sparkle-accent" />
              <h3>Lingo Culture Snack</h3>
            </div>
            <blockquote className="proverb-quote">
              "{langData.cultureVault.proverbOfDay.proverb}"
            </blockquote>
            <p className="proverb-meaning">
              <strong>Meaning:</strong> {langData.cultureVault.proverbOfDay.translation}
            </p>
            <Link href={learnPath('culture')} className="view-vault-btn">
              Explore Culture Vault <ChevronRight size={15} />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
