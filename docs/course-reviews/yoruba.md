# Yoruba course review

Reviewed: 22 December 2026
Status: review done and fixes applied (December 2026). **Needs a native speaker's check** (section 4).
Source reviewed: `src/data/cms/curricula/yoruba.json`, the version the site serves.

| | Before | After |
|---|---|---|
| Units / lessons / questions | 15 / 15 / 300 | unchanged |
| Questions without an explanation | 98 | 0 |
| Sentence builders with at least 4 tiles | 39 of 45 | 45 of 45 |
| Flashcards | 5 | 50 |

## Overall verdict

The course follows the Nigerian school curriculum from Primary 1 to SS 3: alphabet and tones, greetings, numbers, family, verbs, market, time, proverbs, literature and translation. Tone marks are used throughout, which is good. But several basics were wrong, and the flashcard deck was almost empty.

## 1. Bugs (fixed)

- **20 duplicate question IDs:** Unit 2's lesson reused Unit 1's IDs (y-u1-l1-q1…q20), which can confuse progress tracking. Renamed to y-u2-l1-….
- **"above" option** in one question didn't work with shuffled answers; replaced.

## 2. Content errors (fixed)

- **Tone names were wrong:** dò is the low tone, re the mid tone and mi the high tone. The unit subtitle and two questions had them mixed up.
- **ọ̀wọ́** was translated as broom; it means a group or bunch.
- **Numbers:** Ogún (20) had the wrong tone; 300 is Ọ̀ọ́dúnrún.
- About a dozen smaller errors: wrong words in market phrases ("Ó wọ́n jù", ṣẹ́ǹjì), tone and spelling slips (fetí sílẹ̀, Òṣìṣẹ́, tiyín), a vowel-contraction question, a word-builder that used owó (money) for ọwọ́ (hand), and a translation for "artificial intelligence".

## 3. Teaching design (fixed)

- **Explanations:** all 300 questions now have one, including all 60 matching questions.
- **Sentence builders:** prompts are now in English, and six short ones were lengthened.
- **Flashcards:** 45 new cards (greetings, numbers, family, home, verbs, colours, market, food, time), using the course's own words.

## 4. For a native speaker to confirm

These are plausible but couldn't be checked with confidence:

- the folktale closing formula and the ẹ̀bùrú proverb;
- the contraction "rẹja" and the grammar term used for appositives;
- Olú-ẹ̀dá, fọwọ́ rọ́rí, gbé pẹ́rẹ́, ọ̀wọ́n gógó;
- the clock-time wording in Unit 7.
