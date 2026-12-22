# Hausa course review

Reviewed: 22 December 2026
Status: review done and fixes applied (December 2026). **Needs a native speaker's check** (section 4).
Source reviewed: `src/data/cms/curricula/hausa.json`, the version the site serves.

| | Before | After |
|---|---|---|
| Units / lessons / questions | 15 / 15 / 300 | unchanged |
| Questions without an explanation | 100 | 0 |
| Sentence builders with at least 4 tiles | 28 of 40 | 40 of 40 |
| Flashcards | 5 | 50 |

## Overall verdict

Same structure as Yoruba and Igbo: the Nigerian school curriculum from Primary 1 to SS 3, one 20-question lesson per unit, ending with Ajami script, essay writing, literature and translation. The cultural content is rich (Gizo tales, Abubakar Imam, Mamman Shata, Nana Asma'u), but there were errors from the first lesson onwards.

## 1. Bugs (fixed)

- **Duplicate question ID:** ha-u9-l1-q9 appeared in both Unit 9 and Unit 10. The Unit 10 copy is now ha-u10-l1-q9.
- **u11-l1-q3** had two blanks but one answer.
- **u15-l1-q8** stored a different hidden answer ("bannadanci") from the correct one ("annoba").

## 2. Content errors (fixed)

- **Tone and vowel length:** the course said fari/faari differ by vowel length and had the tones of fárī (white) and fàrī (drought) the wrong way round. Lesson 1 now uses gàrī (town) / gárī (flour) and fárī / fàrī correctly.
- **Seasons:** rani was called the harmattan season. The four seasons are damina (rains), kaka (harvest), hunturu (cold harmattan) and rani (hot dry season).
- **A listening question said "iskanci"** (mischief, immorality) where it meant iska (wind).
- **A riddle answer was "gira"** (eyebrow) for cloud; now gajimare.
- **Wrong or unidiomatic forms:** tagari for window (now taga), mai siye (now mai saye), Wannan gida na ne (now Wannan shi ne gidana), sabuwar asibiti (now sabon asibiti), "Aka zaɓi" in a main clause (now "An zaɓi"), tashar da (now tayar da), Waƙar Ya Yabon (now Waƙar Yabon Ubangiji).
- **Folktale formulas:** the closing formula is now "Kurunkus, kan kusu"; the opening call is "Ga ta nan, ga ta nanku!".
- **Literature:** the 1930 Zaria Translation Bureau (later Gaskiya Corporation) replaces an incorrect "founded 1930" claim about Gaskiya/NORLA; Ruwan Bagaja's hero no longer travels "across continents".
- **Dialects:** a matching set of dialect words that couldn't be verified now matches dialect names to their cities; a nonsense question about how Sokoto says "ruwa" now asks about "shina" for "yana".
- **Give-aways:** three fill-ins showed the answer in the sentence; rewritten.
- **Joke options** in the Ajami unit replaced with realistic ones.

## 3. Teaching design (fixed)

- **Explanations:** all 300 questions now have one, including all 60 matching questions.
- **Sentence builders:** prompts are now in English, and twelve short ones were lengthened.
- **Flashcards:** 45 new cards from the course's own vocabulary.

## 4. For a native speaker to confirm

- the proverbs "Kaza mai 'ya'ya…", "Bakin da ya ci gishiri…" and "Wanda bai san gari ba…";
- the Ajami vowel-mark names in Unit 12;
- the subject of the poem "Maraba da Soja";
- the term for artificial intelligence (now "ƙirƙirarriyar basira", as used by BBC Hausa);
- whether "Iya" is the best respectful term for a mother in u2-l1-q6.
