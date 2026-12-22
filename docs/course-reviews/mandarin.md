# Mandarin course review

Reviewed: 22 December 2026
Status: review done and every fix applied (December 2026).
Source reviewed: `src/data/cms/curricula/mandarin.json`, the version the site serves.

| | Before | After |
|---|---|---|
| Units / lessons / questions | 6 / 24 / 192 | unchanged |
| Sentence builders that could be answered | 0 of 24 | 24 of 24 |
| Matching questions with an explanation | 0 of 24 | 24 of 24 |
| Flashcards | 240 | 240 |

## Overall verdict

The course follows the Chinese government's new proficiency standard (GF 0025-2021) alongside HSK levels 1 to 7–9. The Chinese is accurate and the grammar order (了, 过, 把, 被, complements, 虽然……但是……) is sensible. It had one breaking bug and two design problems.

## 1. Bugs (fixed)

- **Sentence builders had no word tiles.** All 24 sentence builders arrived with an empty tile list, so they couldn't be answered. Tiles are restored, each with at least four pieces.
- **Answers were shown with spaces between words** (很高兴 认识 你。). Chinese is written without spaces, so stored answers are now joined up, and the quiz shows Chinese and Japanese answers without spaces (`QuizModal.jsx`).
- **Listening questions had nothing to read aloud.** This was fixed in the earlier site-wide repair (139 audio texts restored across five courses).

## 2. Teaching design (fixed)

- **Instructions for beginners:** Units 1–2 (HSK 1–2) now have English instructions and explanations. The Chinese being practised (characters with pinyin) stays.
- **Correct answers gave themselves away:** in Units 3–6 the right option was usually the longest one and the only one with an English gloss in brackets, e.g. "翻开课本并开始跟着老师朗读 (Open textbooks and start reading along)". About 90 answers were shortened to match the other options, and wrong options were rewritten as mistakes a learner could actually make.
- **Matching explanations:** all 24 now have one (in English for Units 1–2, in Chinese from Unit 3).

## 3. Left for later

- **Units 5–6 lean heavily on policy language:** carbon-peak targets, "digital economy" and similar slogans. They're correct Chinese, but they're a narrow choice of topics for advanced learners. Consider adding everyday, literary and media texts.
- **Only four lessons per unit,** eight questions each. HSK 3–6 in particular would benefit from more practice.
