# Japanese course review

Reviewed: 22 December 2026
Status: review done and every fix applied (December 2026).
Source reviewed: `src/data/cms/curricula/japanese.json`, the version the site serves.

| | Before | After |
|---|---|---|
| Units / lessons / questions | 6 / 24 / 192 | unchanged |
| Sentence builders with at least 4 tiles | 17 of 24 | 24 of 24 |
| Matching questions with an explanation | 0 of 24 | 24 of 24 |
| Flashcards | 240 | 240 |

## Overall verdict

The course follows the JF Standard / JLPT levels from N5 up to N2, then reading for university entrance (EJU) and idioms. The Japanese is natural and the grammar order (て-form, giving and receiving, passive and causative, keigo) is sound.

## 1. Fixes

- **Seven sentence builders had only two or three tiles,** so they could be solved by guessing. All now have at least four.
- **Two listening texts:** the station announcement told passengers to stand *outside* the yellow line (うらがわ); it now says inside (うちがわ), matching the answer. Another mixed a kanji into a kana-only text (ひっち着), which the voice would misread; now ひっちゃく.
- **Answers are shown without spaces** when you get a sentence builder wrong (Japanese is written without spaces); this is a change in `QuizModal.jsx` shared with Mandarin.

## 2. Teaching design (fixed)

- **Instructions for beginners:** Units 1–2 (N5–N4) now have English instructions and explanations; the Japanese being practised stays.
- **Correct answers gave themselves away:** in Units 3–6 the right option was usually far longer and more formal than the others (e.g. "エアコンが稼働状態にあるため、部屋が涼しく快適である"). About 70 were rewritten in plain length-matched Japanese, and wrong options now contain realistic mistakes.
- **Matching explanations:** all 24 now have one.

## 3. Left for later

- **Only four lessons per unit,** with eight questions each; N3 and N2 are thin for the amount of grammar they cover.
- **No kana-learning unit.** The course assumes learners can already read hiragana and katakana. A starter unit on kana would help true beginners.
