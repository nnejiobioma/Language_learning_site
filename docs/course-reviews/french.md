# French course review

Reviewed: 22 December 2026
Status: review done and every fix applied (December 2026). Section 5 records what changed.
Source reviewed: `src/data/cms/curricula/french.json`, the version the site serves.

| | Before | After |
|---|---|---|
| Units | 27 (A1 to C2) | 27, now grouped into six levels on the Learn page |
| Lessons | 41 | 41 |
| Questions | 367 | 508 |
| Questions per lesson | 1 to 20 | 8 to 20 |
| Matching questions with an explanation | 0 of 97 | 113 of 113 |
| Flashcards | 386 | 386 (unchanged) |

## Overall verdict

The French is accurate, and the course is already written for English speakers: instructions and explanations are in English at every level, so French didn't need the "English for beginners" rewrite that Spanish and German did.

The problem was **shape, not language**. Units 1–5 (A1) were rich, with 40–80 questions each, but from Unit 6 the course thinned out fast. Most units from B1 upwards were one lesson of one to four questions. A learner who finished A1 found the rest of the course almost empty: Unit 17 ("Debate") had a single question.

The other problems were the same kind found in Spanish and German:

1. **None of the 97 matching questions had an explanation.**
2. **Wrong options that were jokes** in about 20 beginner questions, so the answer could be found without knowing French.
3. **A handful of broken or misleading questions** (section 2).
4. **No level grouping.** Each unit's level was just "Unit 6", "Unit 7"…, so the Learn page showed 27 separate rows with no A1/A2/B1 headings.

## 1. Bugs (fixed)

- **Sentence builders with too few tiles.** Two word-order questions had only one to three words to arrange (u1-l1-q8, u1-l4-q10). Both now have a full sentence.
- **A tile that was two words.** u1-l1-q7 used "j'ai" as one tile where the lesson teaches "ai (mais)". Fixed.
- **A matching set with a repeated answer** (u2-l2-q3) could lock a learner out under the old quiz code. It is now a "complete the form" set with four different answers. The same redesign was applied to u2-l1-q3.
- **"All of the above" option** (u4-l2-q11). The quiz shuffles options, so "above" makes no sense. Rewritten as "Which is correct after 'beaucoup'?".

## 2. Content errors (fixed)

| Question | Problem | Fix |
|---|---|---|
| u1-l3-q1 | "Mon nom est…" offered as wrong, but it is correct (just formal) | Option removed |
| u1-l4-q13 | "Vingt et une" vs "vingt-et-une": both spellings correct since the 1990 reform | Ambiguity removed; explanation mentions the reform |
| u1-l4-q16 | Asked for "70" without saying where; Belgium and Switzerland say "septante" | Prompt now says "in France"; septante mentioned |
| u5-l2-q7 | Directions sentence had no clear single answer | Now "jusqu'au ___ rouge" → feu |
| u12 conditional | Fill-in accepted more than one form | Rewritten around the journalistic conditional ("l'incendie aurait été causé…") |
| u1-l4-q19 | Sentence builder too short to test word order | "Mon grand-père a soixante-dix-sept ans." |

## 3. Teaching design

### 3.1 The course thinned out after A1 (fixed)

Before: A1 had 308 questions; A2 to C2 together had 59. Every lesson from Unit 6 to Unit 27 now has **8 questions** covering all five question types. That adds 141 new questions, on these topics:

- **A2:** the passé composé with avoir and être, the imparfait, travel, health, the future tense, jobs.
- **B1:** the media, the conditional, the subjunctive, the environment, debate.
- **B2:** culture and history, nuance and the passive, the arts, politics, idioms.
- **C1–C2:** synthesis, philosophy, negotiation, registers, literature, French around the world (Quebec, Belgium, Switzerland, Africa).

A1 is still much bigger than the other levels (308 questions against 24–64). That is a fair balance for a course most people start from zero, but later levels would benefit from second lessons per unit in a future round.

### 3.2 Matching explanations (fixed)

All 113 matching questions, including the new ones, now say why each pair goes together.

### 3.3 Joke options (fixed)

About 20 questions had options no learner would pick. They now offer mistakes a real learner makes: wrong gender, wrong auxiliary, a false friend, the Belgian number. Changed: u1-l1-q4, u1-l2-q17, u1-l3-q12, u1-l4-q5, u1-l4-q20, u2-l2-q20, u2-l3-q6, u2-l4-q6, u3-l1-q8/q14/q17, u3-l2-q1/q6, u4-l1-q14/q19, u4-l3-q17, u5-l2-q11/q16.

### 3.4 Level headings (fixed)

Units now carry real levels: Units 1–5 A1, 6–10 A2, 11–15 B1, 16–20 B2, 21–24 C1, 25–27 C2. The Learn page groups them under six headings instead of 27 rows.

### 3.5 Redesigned matching sets

Three sets tested vocabulary when their instructions asked for grammar. They now match the instruction: past participles (u6-l1-q2), future stems (u10-l1-q2) and subjunctive forms (u14-l1-q2).

## 4. What works well

- Clear English instructions and explanations throughout.
- The beginner units are thorough: alphabet and accents, liaison, numbers up to 100, articles and gender all get proper practice.
- The flashcards are clean and consistent (word, meaning, pronunciation, example); no changes were needed.

## 5. What was done

- 150 existing questions corrected or rewritten (`fr-a`, `fr-b` patches), 141 new questions added.
- Every lesson now has at least 8 questions; every question has an explanation; every multiple-choice, fill-in and listening question has four different options that include the answer.
- Lesson and unit IDs were not changed, so learners keep their progress. New questions were added to the end of existing lessons.
- Tested in the browser: a B1 lesson (Unit 12, new questions) played through to the end with all five question types and no page errors.
