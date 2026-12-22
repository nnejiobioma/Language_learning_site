# Portuguese course review

Reviewed: 22 December 2026
Status: review done and every fix applied (December 2026). Section 6 records what changed.
Source reviewed: `src/data/cms/curricula/portuguese.json`, the version the site serves.

| | Before | After |
|---|---|---|
| Units | 6 | 7 (new starter unit) |
| Lessons | 30 (5 per unit, 8 questions each) | 33 |
| Questions | 240 | 264 |
| Matching questions with an explanation | 0 of 60 | 63 of 63 |
| Flashcards | 240 | 240 (unchanged) |

## Overall verdict

This is **European Portuguese** (Portugal, not Brazil), and the language is accurate and consistent with it: "chamo-me", "ter de", "autocarro", "casa de banho", enclitic pronouns.

The course is built as **two tracks**:

- **Track A, Life & Work (Units 1–3):** modelled on the IEFP "Português Língua de Acolhimento" courses for adults settling in Portugal. It covers tax and social-security numbers, housing, booking public services, job hunting, payslips and contracts.
- **Track B, School (Units 4–6):** modelled on the Portuguese school curriculum. It starts with school life, moves to expository texts and debate, and ends with Camões, Pessoa, Saramago and the 12th-year national exam.

That's a strong idea for immigrants and their children, but it had three problems for a general learner:

1. **There was no real beginning.** Lesson 1.1 opened with tax numbers and the verb *ter*, entirely in Portuguese. Someone starting from zero had nowhere to learn "olá", numbers or "obrigado".
2. **Every instruction was in Portuguese, full of official jargon** ("Avaliação Prática UFCD 10373", "PLA / IEFP", "DGE Ensino Básico").
3. **None of the 60 matching questions had an explanation**, and many wrong options were jokes ("Pesca marítima costeira", "Valeu, fui!").

## 1. Bugs (fixed)

**Fill-ins with two blanks but one answer.** Four questions had two gaps (`___`) but only one word to choose, so the learner could never fill the sentence correctly:

| Question | Before | After |
|---|---|---|
| u1-l1-q3 | "Eu ___ Manuel e ___ residente em Lisboa." | "Eu ___ Manuel e sou residente em Lisboa." → chamo-me |
| u1-l1-q7 | "O senhor Silva ___ cidadão português e ___ passaporte europeu." | "O senhor Silva ___ cidadão português." → é |
| u2-l3-q2 | "Ontem eu não ___ trabalhar porque ___ com febre alta." | One blank → pude |
| u3-l2-q2 | "O vencimento ___ é…; o vencimento ___ é…" | One blank → ilíquido |

## 2. Content errors (fixed)

| Question | Problem | Fix |
|---|---|---|
| u1-l1-q2 | AIMA named as "Agência para a Integração e Migrações" | Full name: Agência para a Integração, Migrações e Asilo |
| u2-l1-q7 | "temos que" marked wrong. It's very common and accepted | Replaced with options that are actually wrong |
| u2-l1-q2 | Options included non-words ("deveram", "devas") | Real forms: deve / devem / deves / devemos |
| u6-l2-q7 | "Pessoa publicou em ___ durante a sua vida" → "vida" (the sentence repeated itself) | "…o único livro em português que Pessoa publicou em ___" → vida |
| u6-l4-q7 | Exam text length given as 200–300 words | Recent national exams ask for 200–350 words |
| u5-l5-q6 | Audio attributed made-up wording to IAVE, the national exams body | Attribution removed; options now test the word limit |
| u6-l3-q3 | Presented an unverified line as a Sophia quotation | Uses her real line from *Arte Poética II*: "A poesia é a minha explicação com o universo." |
| u6-l3-q6 | Presented an invented passage as a Saramago excerpt | Prompt now says it's a text *about* Memorial do Convento |
| u6-l1-q3 | Camões line cut short | Full line: "Cessem do sábio Grego e do Troiano as navegações grandes que fizeram." |
| u6-l5-q1 | Referred to an "underlined clause", but the quiz can't underline | The clause is quoted in the question |
| u2-l2-q1 | "Maximum working week" didn't say private sector (public sector is 35 hours) | Prompt now says "most private-sector workers" |

## 3. Teaching design

### 3.1 No real beginning (fixed)

A new **Starter unit, "Primeiros Passos" (First Steps)**, comes before Unit 1, with English instructions:

- **Lesson 0.1 Olá!** Greetings, introducing yourself, saying where you're from, obrigado/obrigada.
- **Lesson 0.2 Números e Horas.** Numbers, weekdays (segunda-feira…), telling the time, saying your age with *ter*.
- **Lesson 0.3 No Café.** Ordering politely with *queria*, prices, paying by card, and "Fatura com NIF?", which leads into Unit 1.

### 3.2 Instructions in Portuguese (fixed for A1–A2)

All 120 questions in the A1–A2 units (Units 1, 2 and 4) now have English instructions and explanations, as Spanish and German do. The Portuguese being practised stays in Portuguese: sentences, word tiles and audio. Lesson descriptions and unit subtitles are in English too.

Units 3, 5 and 6 (B1 and above) stay in Portuguese, as in the other courses. Their unit subtitles now carry a short English gloss.

### 3.3 Jargon (fixed)

- **Level labels:** "Track A: PLA / IEFP A1–A2 (Vocacional)" is now "Track A: Life & Work (A1–A2)", and the school levels are relabelled the same way.
- **Lesson titles:** "Avaliação Prática UFCD 10373" and similar are now "Revisão Prática (Review)" and so on.

### 3.4 Matching explanations (fixed)

All 63 matching questions now explain the answer: in English for A1–A2 and in Portuguese from B1.

### 3.5 Joke options (fixed)

About 100 questions now have believable wrong options: a nearby number or date, the wrong verb form, a real but different institution. For example, the hotel-receptionist listening question used to offer "Pesca marítima costeira" (coastal fishing). It now offers restaurant waiter, hotel cleaner and shop assistant, so you have to listen.

## 4. What works well

- **Authentic and useful:** the NIF/NISS/Utente forms, Siga appointments, IRS dates, the Livro de Reclamações and payslip deductions (11% social security) are exactly what a newcomer meets.
- **Strong advanced content:** the Camões, Pessoa and Saramago lessons are accurate and well chosen.
- **Even structure:** every lesson has 8 questions covering all five question types.

## 5. Left for later

- **Track B sits after Track A,** so a learner who finishes the B1 work units comes back to A1–A2 school topics in Unit 4. That's by design (two audiences), but a future option is to let learners choose a track.
- **Thin B1 and B2 levels:** each has only one unit, five lessons.
- **Flashcards were not reviewed in depth** beyond a scan for duplicates.

## 6. What was done

- 229 existing questions corrected or rewritten (`pt-a`, `pt-b` patches); 24 new questions in the starter unit (`pt-new`).
- Every question has an explanation; every fill-in has exactly one blank; every multiple-choice, fill-in and listening question has four different options that include the answer.
- Lesson IDs were not changed, so learners keep their progress. Existing learners keep everything they've completed. Their "Up next" card will now suggest the starter lesson first; they can skip it and carry on where they were.
- Tested in the browser: the starter lesson on a phone and Lesson 1.1 on desktop both played through to the end with all five question types and no page errors.
