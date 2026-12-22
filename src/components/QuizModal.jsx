'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useGame } from '../context/GameContext';
import { soundEngine } from '../lib/audio';
import { LANGUAGES } from '../data/languages';
import confetti from 'canvas-confetti';

// Confetti must sit above the lesson window (z-index 200).
const CONFETTI = { zIndex: 1000, disableForReducedMotion: true, colors: ['#22c55e', '#facc15', '#38bdf8', '#f472b6', '#a78bfa', '#fb923c'] };
const fire = (opts) => { try { confetti({ ...CONFETTI, ...opts }); } catch { /* no canvas */ } };
const PRAISE = ['Correct!', 'Great job!', 'Nailed it!', 'Brilliant!', 'Well done!', 'Spot on!'];

// Chinese and Japanese are written without spaces between words.
const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;
const joinTokens = (tokens = []) => tokens.join(tokens.some((t) => CJK.test(t)) ? '' : ' ');
import { 
  X, 
  Heart, 
  Volume2, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  ArrowRight, 
  RotateCcw,
  Award,
  Trophy,
  Target,
  Zap
} from 'lucide-react';
import { shuffleAllOptions } from '../lib/shuffleOptions';
import { splitCourseTitle } from '../lib/courseText';
import './quizModal.css';

// Helper to safely get native/foreign term from a pair
function getPairNative(p) {
  if (!p) return '';
  if (typeof p === 'string') return p;
  if (Array.isArray(p)) return p[0] || '';
  return p.native ?? p.pidgin ?? p.term ?? p.word ?? p.right ?? p.left ?? '';
}

// Helper to safely get english/translation term from a pair
function getPairEnglish(p) {
  if (!p) return '';
  if (typeof p === 'string') return p;
  if (Array.isArray(p)) return p[1] || p[0] || '';
  return p.english ?? p.meaning ?? p.translation ?? p.definition ?? p.left ?? p.right ?? '';
}

// Creates a guaranteed derangement (a shuffle where no item is at the same row/index as the native word)
function derangePairs(pairs) {
  if (!pairs || pairs.length <= 1) return pairs ? [...pairs] : [];

  let shuffled = [...pairs];
  for (let attempt = 0; attempt < 100; attempt++) {
    shuffled = [...pairs].sort(() => Math.random() - 0.5);
    const hasOverlap = shuffled.some((item, idx) => getPairNative(item) === getPairNative(pairs[idx]));
    if (!hasOverlap) {
      return shuffled;
    }
  }

  // Deterministic fallback: cyclic shift by 1 position (guaranteed zero matching row overlaps)
  return pairs.slice(1).concat(pairs.slice(0, 1));
}

// Fisher-Yates shuffle
function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Text a listening question reads aloud (older lesson files use other field names)
function getAudioText(q) {
  return q?.phrase || q?.audioText || q?.audioPhrase || '';
}

// Randomize question order, and the order of each question's answer options,
// every time a lesson starts (the content lists the correct answer first)
function shuffleQuestions(questions) {
  if (!questions || questions.length === 0) return [];
  return shuffleAllOptions(shuffle(questions));
}

export default function QuizModal() {
  const { 
    activeLesson, 
    closeLesson, 
    hearts, 
    onAnswerCorrect, 
    onAnswerWrong, 
    completeLesson,
    combo,
    currentLanguage
  } = useGame();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffledQuestions, setShuffledQuestions] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);
  const [scrambleAnswer, setScrambleAnswer] = useState([]);
  const [availableTokens, setAvailableTokens] = useState([]);
  const [matchedPairs, setMatchedPairs] = useState([]);
  const [selectedNative, setSelectedNative] = useState(null);
  const [selectedEnglish, setSelectedEnglish] = useState(null);
  const [feedbackStatus, setFeedbackStatus] = useState(null); // 'correct' | 'wrong' | null
  const [isFinished, setIsFinished] = useState(false);
  const [praise, setPraise] = useState(PRAISE[0]);
  const [shakeKey, setShakeKey] = useState(0);
  const [streakNow, setStreakNow] = useState(0);
  const [lastGain, setLastGain] = useState(0);
  const [shownXp, setShownXp] = useState(0);
  const [earnedLessonXp, setEarnedLessonXp] = useState(0);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [wrongIds, setWrongIds] = useState([]); // questions missed at least once
  const [bestCombo, setBestCombo] = useState(0);
  const keyHandlerRef = useRef(null);

  // Review mode tracking: ensures learner masters every mistake before advancing
  const [missedQuestionIds, setMissedQuestionIds] = useState([]);
  const [isReviewPhase, setIsReviewPhase] = useState(false);
  const [hadReview, setHadReview] = useState(false);

  const questions = shuffledQuestions.length > 0 ? shuffledQuestions : (activeLesson?.questions || []);
  const currentQ = questions[currentIndex] || null;

  // Guaranteed deranged shuffle of pairs for matching question
  const shuffledEnglishPairs = useMemo(() => {
    if (currentQ?.type === 'matching' && currentQ?.pairs) {
      return derangePairs(currentQ.pairs);
    }
    return [];
  }, [currentQ?.id, currentQ?.prompt]);

  // Randomize question order from the beginning every time a lesson is launched
  useEffect(() => {
    if (activeLesson?.questions) {
      setCurrentIndex(0);
      setIsFinished(false);
      setEarnedLessonXp(0);
      setSelectedOption(null);
      setFeedbackStatus(null);
      setMatchedPairs([]);
      setSelectedNative(null);
      setSelectedEnglish(null);
      setMissedQuestionIds([]);
      setIsReviewPhase(false);
      setHadReview(false);
      setConfirmQuit(false);
      setWrongIds([]);
      setBestCombo(0);
      setShuffledQuestions(shuffleQuestions(activeLesson.questions));
    } else {
      setShuffledQuestions([]);
    }
  }, [activeLesson]);

  // Initialize question state whenever current index or current question changes
  useEffect(() => {
    if (!currentQ) return;
    setSelectedOption(null);
    setFeedbackStatus(null);
    setSelectedNative(null);
    setSelectedEnglish(null);

    if (currentQ.type === 'scramble') {
      setScrambleAnswer([]);
      // Shuffle tokens for sentence builder
      const shuffled = [...currentQ.tokens].sort(() => Math.random() - 0.5);
      setAvailableTokens(shuffled.map((word, i) => ({ id: `${word}-${i}`, word })));
    } else if (currentQ.type === 'matching') {
      setMatchedPairs([]);
    } else if (currentQ.type === 'audio_listen') {
      // Auto-play audio on question load
      const text = getAudioText(currentQ);
      if (text) soundEngine.speak(text, currentLanguage);
    }
  }, [currentIndex, currentQ, currentLanguage]);

  useEffect(() => {
    if (combo > bestCombo) setBestCombo(combo);
  }, [combo, bestCombo]);

  // Lesson complete: confetti from both sides, a few bursts, and the XP counting up.
  useEffect(() => {
    if (!isFinished) return;
    const total = earnedLessonXp + (activeLesson?.xp || 20);
    const timers = [];
    fire({ particleCount: 140, spread: 110, startVelocity: 50, origin: { x: 0.5, y: 0.45 } });
    [250, 650, 1050, 1450].forEach((ms, i) => timers.push(setTimeout(() => {
      fire({ particleCount: 60, angle: 60, spread: 60, startVelocity: 55, origin: { x: 0, y: 0.75 } });
      fire({ particleCount: 60, angle: 120, spread: 60, startVelocity: 55, origin: { x: 1, y: 0.75 } });
      if (i % 2) fire({ particleCount: 40, spread: 360, startVelocity: 30, shapes: ['star'], scalar: 1.3, origin: { x: 0.5, y: 0.3 } });
    }, ms)));
    const start = performance.now();
    let raf = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1100);
      setShownXp(Math.round(total * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFinished]);

  // Keyboard shortcuts: 1-4 pick an option, Enter checks or continues, Esc asks to leave
  useEffect(() => {
    if (!activeLesson) return undefined;
    const onKey = (e) => keyHandlerRef.current && keyHandlerRef.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeLesson]);

  // Keep the page behind the lesson from scrolling
  useEffect(() => {
    if (!activeLesson) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [activeLesson]);

  if (!activeLesson || !currentQ) return null;

  const playAudioPrompt = () => {
    const text = getAudioText(currentQ);
    if (text) {
      soundEngine.speak(text, currentLanguage);
    } else if (currentQ.prompt) {
      soundEngine.speak(currentQ.prompt, currentLanguage);
    }
  };

  // Scramble word token clicks
  const handleSelectToken = (tokenObj) => {
    if (feedbackStatus) return;
    setScrambleAnswer([...scrambleAnswer, tokenObj]);
    setAvailableTokens(availableTokens.filter(t => t.id !== tokenObj.id));
  };

  const handleReturnToken = (tokenObj) => {
    if (feedbackStatus) return;
    setScrambleAnswer(scrambleAnswer.filter(t => t.id !== tokenObj.id));
    setAvailableTokens([...availableTokens, tokenObj]);
  };

  // Pair matching handlers
  // Tiles are tracked by position, so repeated words in a set can't block it.
  // selectedNative = index in currentQ.pairs; selectedEnglish = index in the shuffled right column.
  const handleMatchSelect = (type, idx) => {
    if (feedbackStatus) return;
    if (type === 'native') {
      setSelectedNative(idx);
      if (selectedEnglish !== null) {
        checkPair(idx, selectedEnglish);
      }
    } else {
      setSelectedEnglish(idx);
      if (selectedNative !== null) {
        checkPair(selectedNative, idx);
      }
    }
  };

  const checkPair = (leftIdx, rightIdx) => {
    const pairs = currentQ.pairs || [];
    const rightList = shuffledEnglishPairs.length > 0 ? shuffledEnglishPairs : pairs;
    const left = pairs[leftIdx];
    const right = rightList[rightIdx];
    // Correct if the right tile belongs to this pair, or to another pair with the same text on either side
    const isPair = !!left && !!right && (
      getPairNative(left) === getPairNative(right) || getPairEnglish(left) === getPairEnglish(right)
    );
    if (isPair) {
      soundEngine.playSuccess();
      const newMatches = [...matchedPairs, { l: leftIdx, r: rightIdx }];
      setMatchedPairs(newMatches);
      setSelectedNative(null);
      setSelectedEnglish(null);
      if (newMatches.length === pairs.length) {
        // All pairs matched!
        handleCheckAnswer(true);
      }
    } else {
      soundEngine.playError();
      setSelectedNative(null);
      setSelectedEnglish(null);
    }
  };

  // Validate answer
  const handleCheckAnswer = (isPairComplete = false) => {
    if (feedbackStatus) return;

    let isCorrect = false;

    if (currentQ.type === 'multiple_choice' || currentQ.type === 'audio_listen') {
      isCorrect = selectedOption === currentQ.correctAnswer;
    } else if (currentQ.type === 'scramble') {
      const built = scrambleAnswer.map(t => t.word);
      isCorrect = JSON.stringify(built) === JSON.stringify(currentQ.correctTokens);
    } else if (currentQ.type === 'fill_blank') {
      isCorrect = selectedOption === currentQ.correctAnswer;
    } else if (currentQ.type === 'matching') {
      isCorrect = isPairComplete;
    }

    if (isCorrect) {
      const gained = onAnswerCorrect(15);
      setEarnedLessonXp(prev => prev + gained);
      setFeedbackStatus('correct');
      setLastGain(gained);
      const run = (combo || 0) + 1;
      setStreakNow(run);
      setPraise(run >= 3 ? `${run} in a row!` : PRAISE[Math.floor(Math.random() * PRAISE.length)]);
      // A burst of confetti from the answer tray; bigger on a streak.
      const big = run >= 3;
      fire({ particleCount: big ? 90 : 45, spread: big ? 100 : 70, startVelocity: big ? 45 : 35, origin: { x: 0.5, y: 0.85 }, scalar: 0.9, ticks: 120 });
      // If in review mode, mark this missed question as successfully mastered
      if (isReviewPhase) {
        setMissedQuestionIds(prev => prev.filter(id => id !== currentQ.id));
      }
    } else {
      onAnswerWrong();
      setFeedbackStatus('wrong');
      setStreakNow(0);
      setShakeKey(k => k + 1);
      if (!isReviewPhase) {
        setWrongIds(prev => (prev.includes(currentQ.id) ? prev : [...prev, currentQ.id]));
      }
      // Track this question to be reviewed at the end of the lesson
      setMissedQuestionIds(prev => (prev.includes(currentQ.id) ? prev : [...prev, currentQ.id]));
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Check if there are questions the learner didn't get right
      if (missedQuestionIds.length > 0) {
        const toReview = (activeLesson.questions || []).filter(q => missedQuestionIds.includes(q.id));
        if (toReview.length > 0) {
          setIsReviewPhase(true);
          setHadReview(true);
          setShuffledQuestions(shuffleQuestions(toReview));
          setCurrentIndex(0);
          soundEngine.playStreak();
          return;
        }
      }

      // All questions (and any missed reviews) completed!
      completeLesson(activeLesson.id, activeLesson.xp || 25);
      setIsFinished(true);
    }
  };

  const totalQuestions = activeLesson.questions?.length || questions.length || 1;
  const answeredCount = currentIndex + (feedbackStatus ? 1 : 0);
  const progressPercent = isReviewPhase ? 100 : (answeredCount / questions.length) * 100;
  const accuracy = Math.max(0, Math.round(((totalQuestions - wrongIds.length) / totalQuestions) * 100));
  const lessonText = splitCourseTitle(activeLesson.title || '');

  const isChoice = currentQ.type === 'multiple_choice' || currentQ.type === 'audio_listen' || currentQ.type === 'fill_blank';
  const canCheck = !(
    (currentQ.type === 'scramble' && scrambleAnswer.length === 0) ||
    (isChoice && !selectedOption) ||
    (currentQ.type === 'matching' && matchedPairs.length < (currentQ.pairs || []).length)
  );

  const TYPE_LABELS = {
    multiple_choice: 'Choose the right answer',
    audio_listen: 'Listen and choose',
    fill_blank: 'Fill in the blank',
    scramble: 'Build the sentence',
    matching: 'Match the pairs',
  };

  const requestClose = () => {
    if (isFinished || (currentIndex === 0 && !feedbackStatus)) {
      closeLesson();
    } else {
      setConfirmQuit(true);
    }
  };

  keyHandlerRef.current = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (confirmQuit) setConfirmQuit(false);
      else requestClose();
      return;
    }
    if (confirmQuit) return;
    if (isFinished) {
      if (e.key === 'Enter') { e.preventDefault(); closeLesson(); }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (feedbackStatus) handleNextQuestion();
      else if (canCheck) handleCheckAnswer(false);
      return;
    }
    if (!feedbackStatus && isChoice && /^[1-9]$/.test(e.key)) {
      const opt = (currentQ.options || [])[Number(e.key) - 1];
      if (opt !== undefined) setSelectedOption(opt);
    }
  };

  return (
    <div className="quiz-modal-overlay" role="dialog" aria-modal="true" aria-label={`Lesson: ${lessonText.title}`}>
      <div className={`quiz-modal-container${shakeKey ? (shakeKey % 2 ? ' shake-a' : ' shake-b') : ''}`}>
        {/* Top bar */}
        <div className="quiz-top-bar">
          <button
            className="quiz-close-btn"
            onClick={requestClose}
            aria-label="Leave lesson"
          >
            <X size={22} />
          </button>

          <div className="quiz-progress">
            <div
              className="quiz-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={questions.length}
              aria-valuenow={isFinished ? questions.length : answeredCount}
              aria-label="Lesson progress"
            >
              <div
                className={`quiz-progress-fill ${isReviewPhase && !isFinished ? 'is-review' : ''}`}
                style={{ width: `${isFinished ? 100 : progressPercent}%` }}
              />
            </div>
            {!isFinished && (
              <span className="quiz-progress-count">
                {isReviewPhase ? 'Review ' : ''}{currentIndex + 1}/{questions.length}
              </span>
            )}
          </div>

          <div className="quiz-hearts-pill" aria-label={`${hearts} hearts left`}>
            <Heart size={20} className="heart-fill-icon" />
            <span>{hearts}</span>
          </div>
        </div>

        {/* Leave confirmation */}
        {confirmQuit && (
          <div className="quiz-quit-bar" role="alertdialog" aria-label="Leave this lesson?">
            <p>
              <strong>Leave this lesson?</strong> Your answers so far won't be saved.
            </p>
            <div className="quiz-quit-actions">
              <button className="quiz-quit-stay" onClick={() => setConfirmQuit(false)} autoFocus>
                Keep going
              </button>
              <button className="quiz-quit-leave" onClick={closeLesson}>
                Leave
              </button>
            </div>
          </div>
        )}

        {isFinished ? (
          /* Finished screen */
          <div className="lesson-finished-screen">
            <div className="finish-hero" aria-hidden="true">
              <span className="finish-rays" />
              <span className="finish-star s1">★</span>
              <span className="finish-star s2">★</span>
              <span className="finish-star s3">★</span>
              <div className="finish-badge">
                <Trophy size={44} />
              </div>
            </div>
            <h2 className="finish-title">Lesson complete!</h2>
            <p className="finish-subtitle">
              {lessonText.title} · {LANGUAGES[currentLanguage]?.name || 'your course'}
            </p>

            {hadReview && (
              <div className="review-mastered-note">
                <Sparkles size={16} />
                <span>You went back over every question you missed</span>
              </div>
            )}

            <div className="finish-metrics-grid">
              <div className="finish-metric-card is-xp">
                <span className="metric-icon"><Zap size={18} /></span>
                <span className="metric-val">+{shownXp}</span>
                <span className="metric-label">XP earned</span>
              </div>
              <div className="finish-metric-card is-accuracy">
                <span className="metric-icon"><Target size={18} /></span>
                <span className="metric-val">{accuracy}%</span>
                <span className="metric-label">First-try accuracy</span>
              </div>
              <div className="finish-metric-card is-combo">
                <span className="metric-icon"><Award size={18} /></span>
                <span className="metric-val">{bestCombo}</span>
                <span className="metric-label">Best streak</span>
              </div>
            </div>

            <button className="continue-big-btn finish-btn" onClick={closeLesson} autoFocus>
              Continue <ArrowRight size={20} />
            </button>
          </div>
        ) : (
          /* Active question */
          <div className="quiz-body-scroll">
            <div className="quiz-body-content">
              <div className="quiz-badges">
                <span className="quiz-type-label">{TYPE_LABELS[currentQ.type] || 'Question'}</span>
                {isReviewPhase && (
                  <span className="review-phase-badge">
                    <RotateCcw size={14} />
                    Practising what you missed
                  </span>
                )}
                {combo > 1 && (
                  <span className="combo-floating-badge">🔥 {combo} in a row</span>
                )}
              </div>

              {/* Question prompt */}
              <div className="question-prompt-header">
                {(currentQ.type !== 'fill_blank' || currentQ.sentence) && (
                  <h2 className="q-prompt-text">{currentQ.prompt}</h2>
                )}

                {currentQ.type === 'audio_listen' && (
                  <div className="audio-prompt-box">
                    <button
                      className="big-audio-play-btn"
                      onClick={playAudioPrompt}
                      aria-label="Play the audio again"
                    >
                      <Volume2 size={32} />
                    </button>
                    <span className="audio-tap-hint">Tap to hear it again</span>
                  </div>
                )}
              </div>

              <div className="question-interactive-area">
                {/* Multiple choice & listening */}
                {(currentQ.type === 'multiple_choice' || currentQ.type === 'audio_listen') && (
                  <div className="options-grid">
                    {currentQ.options.map((opt, idx) => {
                      const isPicked = selectedOption === opt;
                      const isRight = feedbackStatus && opt === currentQ.correctAnswer;
                      const isWrongPick = feedbackStatus === 'wrong' && isPicked;
                      return (
                        <button
                          key={idx}
                          className={`option-card-btn ${isPicked ? 'selected' : ''} ${isRight ? 'is-right' : ''} ${isWrongPick ? 'is-wrong' : ''}`}
                          onClick={() => !feedbackStatus && setSelectedOption(opt)}
                          disabled={feedbackStatus !== null}
                          aria-pressed={isPicked}
                        >
                          <span className="option-index">{idx + 1}</span>
                          <span className="option-text">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Sentence builder */}
                {currentQ.type === 'scramble' && (
                  <div className="scramble-builder-area">
                    <div className="scramble-drop-line">
                      {scrambleAnswer.length === 0 ? (
                        <span className="drop-placeholder">Tap the words below in the right order</span>
                      ) : (
                        scrambleAnswer.map((tok) => (
                          <button
                            key={tok.id}
                            className="word-token-chip active"
                            onClick={() => handleReturnToken(tok)}
                          >
                            {tok.word}
                          </button>
                        ))
                      )}
                    </div>

                    <div className="word-bank-tray">
                      {availableTokens.map((tok) => (
                        <button
                          key={tok.id}
                          className="word-token-chip"
                          onClick={() => handleSelectToken(tok)}
                        >
                          {tok.word}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Matching pairs */}
                {currentQ.type === 'matching' && (
                  <div className="matching-columns-grid">
                    <div className="matching-col">
                      {(currentQ.pairs || []).map((p, i) => {
                        const nativeText = getPairNative(p);
                        const isMatched = matchedPairs.some((m) => m.l === i);
                        const isSelected = selectedNative === i;
                        return (
                          <button
                            key={i}
                            className={`match-tile-btn ${isMatched ? 'matched' : ''} ${isSelected ? 'selected' : ''}`}
                            onClick={() => !isMatched && handleMatchSelect('native', i)}
                            disabled={isMatched}
                          >
                            {nativeText}
                          </button>
                        );
                      })}
                    </div>

                    <div className="matching-col">
                      {(shuffledEnglishPairs.length > 0 ? shuffledEnglishPairs : (currentQ.pairs || [])).map((p, i) => {
                        const englishText = getPairEnglish(p);
                        const isMatched = matchedPairs.some((m) => m.r === i);
                        const isSelected = selectedEnglish === i;
                        return (
                          <button
                            key={`${englishText}-${i}`}
                            className={`match-tile-btn ${isMatched ? 'matched' : ''} ${isSelected ? 'selected' : ''}`}
                            onClick={() => !isMatched && handleMatchSelect('english', i)}
                            disabled={isMatched}
                          >
                            {englishText}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Fill in the blank */}
                {currentQ.type === 'fill_blank' && (() => {
                  const raw = currentQ.sentence || currentQ.prompt || '';
                  const normalized = raw.includes('___') ? raw : raw.replace(/_{3,}/g, '___');
                  const parts = normalized.includes('___') ? normalized.split('___') : [normalized, ''];
                  return (
                    <div className="fill-blank-area">
                      <p className="sentence-with-blank">
                        {parts.map((part, i, arr) => (
                          <React.Fragment key={i}>
                            <span>{part}</span>
                            {i < arr.length - 1 && (
                              <span className={`blank-slot ${selectedOption ? 'filled' : ''} ${feedbackStatus || ''}`}>
                                {selectedOption || '\u00a0'}
                              </span>
                            )}
                          </React.Fragment>
                        ))}
                      </p>

                      <div className="blank-options-row">
                        {(currentQ.options || []).map((opt, i) => (
                          <button
                            key={i}
                            className={`blank-option-chip ${selectedOption === opt ? 'selected' : ''} ${feedbackStatus && opt === currentQ.correctAnswer ? 'is-right' : ''} ${feedbackStatus === 'wrong' && selectedOption === opt ? 'is-wrong' : ''}`}
                            onClick={() => !feedbackStatus && setSelectedOption(opt)}
                            disabled={feedbackStatus !== null}
                            aria-pressed={selectedOption === opt}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* Bottom tray: check button, then feedback */}
        {!isFinished && (
          <div className={`quiz-footer-tray ${feedbackStatus || ''}`} aria-live="polite">
            {feedbackStatus === 'correct' && lastGain > 0 && (
              <span key={currentIndex + (isReviewPhase ? 'r' : '')} className={`feedback-xp${streakNow >= 3 ? ' is-streak' : ''}`} aria-hidden="true">
                +{lastGain} XP{streakNow >= 3 ? ' 🔥' : ''}
              </span>
            )}
            <div className="footer-tray-inner">
              {feedbackStatus ? (
                <div className={`feedback-message ${feedbackStatus}`}>
                  <span className="feedback-icon" aria-hidden="true">
                    {feedbackStatus === 'correct' ? <CheckCircle2 size={26} /> : <XCircle size={26} />}
                  </span>
                  <div className="feedback-text">
                    <strong className="feedback-title">
                      {feedbackStatus === 'correct'
                        ? (isReviewPhase ? 'Got it this time!' : praise)
                        : 'Not quite'}
                    </strong>
                    {feedbackStatus === 'wrong' && currentQ.correctAnswer && (
                      <p className="correct-answer-text">
                        Answer: <strong>{currentQ.correctAnswer}</strong>
                      </p>
                    )}
                    {feedbackStatus === 'wrong' && !currentQ.correctAnswer && currentQ.type === 'scramble' && (
                      <p className="correct-answer-text">
                        Answer: <strong>{joinTokens(currentQ.correctTokens)}</strong>
                      </p>
                    )}
                    {currentQ.explanation && (
                      <p className="explanation-text">{currentQ.explanation}</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="footer-hint">
                  {isChoice ? 'Press 1–4 to choose, then Enter' : 'Press Enter to check'}
                </p>
              )}

              {!feedbackStatus ? (
                <button
                  className="check-answer-btn"
                  onClick={() => handleCheckAnswer(false)}
                  disabled={!canCheck}
                  id="quiz-check-answer-button"
                >
                  Check
                </button>
              ) : (
                <button
                  className={`continue-big-btn ${feedbackStatus}`}
                  onClick={handleNextQuestion}
                  id="quiz-continue-button"
                  autoFocus
                >
                  Continue <ArrowRight size={20} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
