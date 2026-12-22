'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import { LANGUAGES } from '../data/languages';
import { soundEngine } from '../lib/audio';
import { Volume2, ChevronLeft, ChevronRight, Check, Shuffle, Pencil, Plus } from 'lucide-react';
import { useCanEditLessons, useSavedCards } from '../lib/lessonEditing';
import FlashcardEditor from './FlashcardEditor';
import './flashcards.css';

export default function FlashcardsView() {
  const { currentLanguage } = useGame();
  const langData = LANGUAGES[currentLanguage] || LANGUAGES.pidgin;

  // Editors (the site's admin accounts) can edit and add cards.
  const canEdit = useCanEditLessons();
  const cards = useSavedCards(canEdit, currentLanguage, langData.flashcards || []);
  const [cardEditor, setCardEditor] = useState(null);
  const [editorToast, setEditorToast] = useState('');
  const [focusCardId, setFocusCardId] = useState(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [masteredIds, setMasteredIds] = useState([]);

  const categories = ['All', ...new Set(cards.map((c) => c.category))];

  const filteredCards = selectedCategory === 'All'
    ? cards
    : cards.filter((c) => c.category === selectedCategory);

  const deckSize = filteredCards.length;
  const currentCard = filteredCards[currentIndex] || filteredCards[0];

  // After a save: show the saved card. After deleting a group's last card: show all.
  useEffect(() => {
    if (!deckSize && selectedCategory !== 'All') {
      setSelectedCategory('All');
      setCurrentIndex(0);
      return;
    }
    if (currentIndex >= deckSize && deckSize) setCurrentIndex(deckSize - 1);
    if (focusCardId) {
      const i = filteredCards.findIndex((c) => c.id === focusCardId);
      if (i !== -1) {
        setCurrentIndex(i);
        setIsFlipped(false);
        setFocusCardId(null);
      }
    }
  }, [deckSize, selectedCategory, currentIndex, focusCardId, filteredCards]);

  useEffect(() => {
    if (!editorToast) return undefined;
    const t = setTimeout(() => setEditorToast(''), 9000);
    return () => clearTimeout(t);
  }, [editorToast]);

  const openCardEditor = (mode) =>
    setCardEditor({
      mode,
      language: currentLanguage,
      languageName: langData.name,
      card: mode === 'edit' ? currentCard : null,
      afterId: currentCard?.id,
      categories: categories.filter((c) => c !== 'All' && c),
      defaultCategory: selectedCategory !== 'All' ? selectedCategory : currentCard?.category || '',
    });

  // Reset to the full deck when the language changes
  useEffect(() => {
    setSelectedCategory('All');
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [currentLanguage]);

  const speak = useCallback((text) => {
    soundEngine.speak(text, currentLanguage);
  }, [currentLanguage]);

  const goNext = useCallback(() => {
    if (!deckSize) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % deckSize);
  }, [deckSize]);

  const goPrev = useCallback(() => {
    if (!deckSize) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + deckSize) % deckSize);
  }, [deckSize]);

  const shuffle = () => {
    if (!deckSize) return;
    setIsFlipped(false);
    setCurrentIndex(Math.floor(Math.random() * deckSize));
  };

  const toggleMastered = useCallback((cardId) => {
    setMasteredIds((prev) => {
      if (prev.includes(cardId)) return prev.filter((id) => id !== cardId);
      soundEngine.playSuccess();
      return [...prev, cardId];
    });
  }, []);

  // Keyboard: Space/Enter flip, arrows move, M marks learned
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (document.querySelector('[role="dialog"], .quiz-modal-overlay, .heart-modal-overlay')) return;

      if (e.key === ' ' || (e.key === 'Enter' && tag !== 'BUTTON' && tag !== 'A')) {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if ((e.key === 'm' || e.key === 'M') && currentCard) {
        toggleMastered(currentCard.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, toggleMastered, currentCard]);

  if (!currentCard) {
    if (!canEdit) return null;
    return (
      <div className="card-editor-row">
        <p>This course has no flashcards yet.</p>
        <button type="button" className="lesson-edit-btn" onClick={() => openCardEditor('new')}>
          <Plus size={13} /> Add the first card
        </button>
        {cardEditor && (
          <FlashcardEditor
            target={cardEditor}
            onClose={() => setCardEditor(null)}
            onSaved={(message, savedId) => {
              setCardEditor(null);
              setEditorToast(message);
              if (savedId) setFocusCardId(savedId);
            }}
          />
        )}
      </div>
    );
  }

  const isCurrentMastered = masteredIds.includes(currentCard.id);
  const masteredPct = cards.length ? (masteredIds.length / cards.length) * 100 : 0;

  return (
    <div className="flashcards-container">
      <div className="flashcards-header">
        <div className="header-meta">
          <h2 className="view-title">Flashcards</h2>
          <p className="view-subtitle">Essential {langData.name} words and phrases.</p>
        </div>

        <div className="flashcards-toolbar">
          <label className="deck-select-label">
            <span className="sr-only">Choose a unit</span>
            <select
              className="deck-select"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? `All units (${cards.length} cards)` : cat}
                </option>
              ))}
            </select>
          </label>

          <div className="mastery-stat-card" aria-label={`${masteredIds.length} of ${cards.length} cards learned`}>
            <span className="mastery-score">{masteredIds.length}/{cards.length} learned</span>
            <div className="mastery-bar-track">
              <div className="mastery-bar-fill" style={{ width: `${masteredPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="card-stage-wrapper">
        <div
          className={`flashcard-3d-scene ${isFlipped ? 'flipped' : ''}`}
          onClick={() => setIsFlipped((f) => !f)}
          role="button"
          tabIndex={0}
          aria-label={isFlipped ? 'Show the word' : 'Show the meaning'}
        >
          {/* Front: the word */}
          <div className="flashcard-face flashcard-front" aria-hidden={isFlipped}>
            <div className="card-top-tags">
              <span className="card-cat-tag">{currentCard.category}</span>
              <button
                type="button"
                className={`mastery-star-btn ${isCurrentMastered ? 'mastered' : ''}`}
                onClick={(e) => { e.stopPropagation(); toggleMastered(currentCard.id); }}
                aria-pressed={isCurrentMastered}
              >
                <Check size={16} />
                <span>{isCurrentMastered ? 'Learned' : 'Mark learned'}</span>
              </button>
            </div>

            <div className="card-main-word-area">
              <span className="card-word-native">{currentCard.front}</span>
              {currentCard.phonetic && <span className="card-phonetic">/{currentCard.phonetic}/</span>}
              <button
                type="button"
                className="card-audio-speaker-btn"
                onClick={(e) => { e.stopPropagation(); speak(currentCard.front); }}
                aria-label="Listen to pronunciation"
              >
                <Volume2 size={20} />
                <span>Listen</span>
              </button>
            </div>

            <div className="card-bottom-hint">Tap to see the meaning</div>
          </div>

          {/* Back: meaning and example */}
          <div className="flashcard-face flashcard-back" aria-hidden={!isFlipped}>
            <div className="card-top-tags">
              <span className="card-cat-tag">Meaning</span>
            </div>

            <div className="card-main-word-area">
              <span className="card-translation-text">{currentCard.back}</span>
              {currentCard.phonetic && <span className="card-phonetic">{currentCard.front} · /{currentCard.phonetic}/</span>}
              {currentCard.example && (
                <div className="card-example-box">
                  <span className="example-label">Example</span>
                  <p className="example-quote">{currentCard.example}</p>
                </div>
              )}
            </div>

            <div className="card-bottom-hint">Tap to see the word</div>
          </div>
        </div>
      </div>

      <div className="flashcards-controls-row">
        <button type="button" className="card-nav-arrow-btn" onClick={goPrev} aria-label="Previous card">
          <ChevronLeft size={20} />
        </button>

        <span className="card-counter-indicator">{currentIndex + 1} / {deckSize}</span>

        <button type="button" className="card-nav-arrow-btn" onClick={goNext} aria-label="Next card">
          <ChevronRight size={20} />
        </button>

        <button type="button" className="shuffle-btn" onClick={shuffle}>
          <Shuffle size={16} />
          <span>Shuffle</span>
        </button>
      </div>

      {canEdit && (
        <div className="card-editor-row">
          <button type="button" className="lesson-edit-btn" onClick={() => openCardEditor('edit')}>
            <Pencil size={13} /> Edit this card
          </button>
          <button type="button" className="lesson-edit-btn" onClick={() => openCardEditor('new')}>
            <Plus size={13} /> Add card
          </button>
        </div>
      )}

      {cardEditor && (
        <FlashcardEditor
          target={cardEditor}
          onClose={() => setCardEditor(null)}
          onSaved={(message, savedId, category) => {
            setCardEditor(null);
            setEditorToast(`${message} Everyone else sees it in about 2–3 minutes, once the site has rebuilt.`);
            if (savedId) {
              if (selectedCategory !== 'All' && category !== selectedCategory) setSelectedCategory(category);
              setFocusCardId(savedId);
            }
          }}
        />
      )}
      {editorToast && (
        <div className="editor-toast" role="status">
          <span>{editorToast}</span>
          <button type="button" onClick={() => setEditorToast('')} aria-label="Dismiss">✕</button>
        </div>
      )}

      <p className="keyboard-hint" aria-hidden="true">
        <kbd>Space</kbd> flip · <kbd>←</kbd> <kbd>→</kbd> move · <kbd>M</kbd> mark learned
      </p>
    </div>
  );
}
