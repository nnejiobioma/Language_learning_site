# Spanish course review

Reviewed: 22 December 2026
Status: all six steps of the plan below are done (see sections 4–7).
Source reviewed: `src/data/cms/curricula/spanish.json`. This is the version the site actually serves: when the CMS file has units, it replaces the `spanishLessons*.js` files.

| | |
|---|---|
| Units | 20 (4 each at A1, A2, B1, B2, C1/C2) |
| Lessons | 40 (2 per unit, 10 questions each, 20 XP each) |
| Questions | 400: 136 multiple choice, 94 fill in the blank, 75 matching, 74 word order, 21 listening |
| Flashcards | 800 (40 per unit) |

## Overall verdict

The Spanish itself is mostly accurate. The grammar order follows a recognised syllabus (the Instituto Cervantes plan), and the B1–B2 material is strong.

The course falls down in three places:

1. **Four bugs stop the quizzes from testing anything.** Three of them affect every language on the site, not just Spanish (section 1).
2. **Beginners can't read it.** Every instruction and explanation is in Spanish, often in grammar jargon, from Unit 1 onwards.
3. **Many wrong options are absurd** ("Recomienda quemar el cuadro", "Hablar cantando ópera"). A learner can often find the right answer without knowing any Spanish.

About 12 questions have a factual problem: two correct answers, or a wrong explanation. They are listed in section 2.

---

## 1. Bugs that break the quizzes

### 1.1 The correct answer is always option 1 (all languages)

In all 251 Spanish questions that have options, the correct answer is listed first. The quiz screen shuffles question order, word tiles and matching pairs, but **not answer options**. So a learner who always picks the top option scores 100%.

Every other language has the same pattern:

| Language | Correct answer first |
|---|---|
| Finnish | 319 of 319 |
| Pidgin | 336 of 336 |
| French | 226 of 227 |
| German | 200 of 200 |
| Hausa | 199 of 200 |
| Igbo, Yoruba | 194 of 195 each |
| Mandarin, Japanese | 144 of 144 each |
| Portuguese | 150 of 150 |
| Swedish | 120 of 120 |

**Fix:** shuffle the options in `src/components/QuizModal.jsx` when each question loads. That is one small code change and fixes every language at once, without editing any content.

### 1.2 The listening questions have nothing to listen to (5 languages)

The original lesson files give each listening question an `audioText`, the sentence to read aloud. For example, Unit 1 has "¡Buenos días! ¿Cómo amaneció hoy?". When the course was imported into the CMS, that field was dropped. Because the sentence is missing, the quiz reads out the instruction instead ("Escucha el saludo y elige..."), so the question can't be answered.

All 21 Spanish listening questions are affected. So is every listening question in German (40), Portuguese (30), Mandarin (24) and Swedish (24).

**Fix:** copy each question's `audioText` from the original JS files into the CMS JSON's `phrase` field. Also make the quiz accept either field name.

### 1.3 Matching exercises match the wrong thing

The original files give grammar matching pairs a `left` and `right` value, for example *Abrir ↔ Abierto*. The CMS import kept only the English gloss, so the exercise shows *Abrir ↔ To open*. As a result, about 15 Spanish matching questions no longer test what their instruction says:

| Question | Instruction says | Learner actually sees |
|---|---|---|
| U1 L1 Q2 | Match pronouns to the form of *ser* | Yo ↔ "I am" (should be Yo ↔ soy) |
| U5 L2 Q7 | Imperfect forms of *ser* | Yo ↔ "I was" (should be era) |
| U7 L2 Q5 | Irregular *tú* commands | Poner ↔ "Put" (should be pon) |
| U9 L1 Q6 | Irregular participles | Abrir ↔ "To open" (should be abierto) |
| U10 L1 Q7 | Present subjunctive, 1st person | Ser ↔ "To be" (should be sea) |

**Fix:** where an original `right` value exists, use it as the answer side of the pair.

### 1.4 Matching questions have no explanation

None of the 75 matching questions has an explanation, so learners who get one wrong aren't told why. This is also the case in most other languages.

---

## 2. Content errors in the Spanish course

### Two options are correct

These are the most damaging, because a learner who knows Spanish is marked wrong.

| ID | Question | Problem | Suggested fix |
|---|---|---|---|
| es-u3-l2-q2 | ¿Cuánto ___ este kilo de manzanas? | "vale" is as correct as "cuesta" | Replace "vale" with "costar" |
| es-u3-l2-q5 | ¿…se sigue todo ___? | "derecho" is also correct (the explanation even says so) | Replace "derecho" with "delante" |
| es-u9-l2-q7 | ¿Ustedes ya ___ leído esta novela? | "han" is correct, and more natural than "habían" | Make "han" the answer and the lesson topic, or add context: "Cuando empezó el curso, ¿ustedes ya ___ leído…?" |
| es-u15-l1-q10 | …amplió sus salas ___ que los visitantes pudieran… | "de modo" gives "de modo que", which is also correct | Replace "de modo" with "por" or "a fin" |
| es-u18-l1-q5 | Apenas ___ el sol…, cuando… | "despuntaba" is also correct and natural | Replace "despuntaba" with "despunte" |
| es-u7-l2-q8 | Hijos, ___ las manos… | "lávense" is correct for most of Latin America | Replace it with "laváis" |
| es-u13-l1-q8 | Las actas ___ archivadas… | "eran" is also grammatical (a habitual action) | Replace it with "habían" |

### Wrong or misleading text

| ID | Problem | Suggested fix |
|---|---|---|
| es-u13-l2-q10 | The answer mixes 1st and 3rd person ("Quedo a su disposición… y les saluda atentamente") | "Quedo a su entera disposición. Atentamente," |
| es-u17-l2-q5 | "¿Ha habido vastedad de tierras en esta comarca?" is not an archaic structure and isn't natural Spanish | Replace it with a real archaism, e.g. "Vide un hombre en el camino" (*vide* = *vi*) |
| es-u18-l2-q4 | Labelled "negación expletiva", but the sentence has none | Relabel it as "juicio enfático con *nadie*", or use a real expletive negation: "Hasta que no llegue, no empezamos" |
| es-u5-l2-q4 | The prompt says "narración histórica", but the audio is "El año pasado viajé…" | Change the prompt to "Escucha la frase…" |
| es-u5-l1-q8 | Wrong option "Hacia" is missing its accent | "Hacía" |
| es-u6-l2-q8, es-u9-l1-q8 | The explanation says "Conjunción" | "Conjugación" |
| es-u19-l1-q1 | The explanation says "instancias e instancias" | "instancias y escritos" |

### Flashcard errors

| ID | Problem | Suggested fix |
|---|---|---|
| es-fc-u20-03 | A card about Quevedo's *conceptismo* quotes a line by Gracián | Use a Quevedo line, e.g. "Polvo serán, mas polvo enamorado" |
| es-fc-u20-30 | "el epífrasis" should be feminine | "la epífrasis" |
| es-fc-u20-15, es-fc-u20-28 | Duplicates of es-fc-u15-19 and es-fc-u15-28 | Replace them with new terms |
| es-fc-u1-12, es-fc-u1-15 | Pronunciation "EH-lyah", "EH-lyos" | "EH-yah", "EH-yos" (*ll* sounds like *y* almost everywhere) |
| Whole deck | A1–B2 respellings use Latin American *s* ("GRAH-syahs"), C1 uses Spain's *th* ("KROOTH") | Choose one standard, or show both on the cards where they differ |

---

## 3. Teaching design

### 3.1 Beginners can't read the instructions

Unit 1, Lesson 1 asks a beginner questions like:

- "¿Cuál es la terminación regular de primera persona singular (yo) para el presente de indicativo en las tres conjugaciones (-ar, -er, -ir)?"
- The explanations mention "el fonema nasal palatal /ɲ/", "acento prosódico" and "perífrasis incoativa".

A real A1 learner can't read these. **Recommendation:**

- A1–A2: write instructions and explanations in English, and keep the Spanish in the exercise itself.
- B1: give instructions in Spanish and explanations in English.
- B2 and above: all Spanish.

### 3.2 Too many questions test grammar terms instead of using the language

About 55 of the 400 questions ask about grammar terms or literature facts rather than using Spanish. Examples: "¿Cómo se compone el condicional compuesto?", "¿Qué modo exige 'Creo que'?", "¿A qué movimiento pertenece el Guernica?". Units 15, 18 and 20 have the most.

**Recommendation:** rewrite about half of them as usage questions. For example:

- Instead of "¿Qué modo exige *No creo que*?"
- ask the learner to complete "No creo que Ana ___ (venir) mañana."

### 3.3 Wrong options are too easy to rule out

Many multiple-choice questions have one plausible answer and three joke options:

- "Hambre" as a diagnosis for cough and fever
- "Comer comida chatarra" as doctor's advice
- "Chao bacano" as a formal letter closing
- "Preguntar la hora al lector"
- "Recomienda quemar el cuadro"

**Recommendation:** make every wrong option a mistake real learners make, such as the wrong tense, the wrong gender or a false friend.

### 3.4 The beginner levels are too thin

A1 has 4 units × 2 lessons × 10 questions, which is 80 questions in total. Unit 1 alone covers *ser*, *estar*, regular verbs, the alphabet, numbers to 100 and nationalities. Meanwhile C1/C2 spends a whole unit on legal procedure (*recurso de alzada*, *condena en costas*) and another on literary history.

**Recommendation:**

- Give each A1–A2 unit 3–4 lessons.
- Split Unit 1 in two: greetings and *ser*; then numbers, countries and *estar*.
- At C1/C2, move the literary-trivia questions into the Culture section, and replace them with advanced language skills such as register, nuance and idioms.

### 3.5 Flashcards

The A1–B1 cards are good: one word or phrase each, a pronunciation, a short explanation and a natural example.

From B1 onwards, many cards are grammar terms instead of vocabulary (e.g. "Pretérito Pluscuamperfecto", "Participio invariable"). Units 19–20 are literature encyclopedia entries in English, some over 40 words long. In addition, 12 cards cram several items onto one card (e.g. "Cero, Uno, Dos, Tres").

**Recommendation:**

- Keep one item per card.
- Move the grammar-term cards into the lesson explanations.
- Shorten the C1/C2 cards to the word or phrase, a brief meaning and a quote.

---

## 4. Proposed plan

| Step | What | Size | Effect |
|---|---|---|---|
| 1 | Shuffle answer options in lesson quizzes **and exams** | Code change | Done. Fixes 1.1 for every language |
| 2 | Restore listening text (Spanish, German, Portuguese, Mandarin, Swedish: 139 questions) and the Spanish matching answers (73 questions) | Script | Done. Fixes 1.2 and 1.3 |
| 3 | Fix the content errors in section 2 | Spanish CMS file | Done (21 edits) |
| 4 | English instructions and explanations for A1–A2 (Units 1–8, 160 questions) | Rewrite | Done. All 160 A1–A2 questions have English instructions and explanations |
| 5 | Add explanations to all 75 matching questions; replace joke wrong options | Rewrite | Done. 75 matching explanations; joke options replaced in 43 questions |
| 6 | Expand A1–A2 to 3–4 lessons per unit; rebalance C1/C2 | New content | Done. 8 new A1–A2 lessons; Units 19–20 rebalanced |

Steps 1–3 are fixes with no judgement calls. Steps 4–5 rewrite existing content without changing the course's structure. Step 6 adds new lessons, so it needs your approval.

## 5. Notes from carrying out steps 1–3

- **Exams.** Exam answers were not in random order either. Depending on the exam, the correct answer was almost always option 1 or option 2. Exams now shuffle their options too. Options labelled `A)`… `D)` are relabelled in the new order. Two exam explanations that said "option B" now say "the correct answer".
- **Matching.** The Spanish matching pairs were restored from the original lesson files, so some vocabulary pairs at A1–A2 now use short Spanish definitions instead of English glosses. This matches their instructions, but it is harder for beginners; step 4 switched the vocabulary pairs back to English meanings.
- **Yoruba.** Some question IDs are used twice (for example `y-u1-l1-q2` appears for two different questions). Nothing seems to break, but it should be checked when Yoruba is reviewed.
- **Old lesson files.** The `spanishLessons*.js` files were not edited, because the site serves the CMS version.

## 6. Notes from carrying out steps 4–5

- **What stays in Spanish at A1–A2.** Instructions, explanations and comprehension answers ("What is Laura's job?" → "A doctor at a hospital") are now in English. The Spanish being practised stays in Spanish: the fill-in sentences, the word tiles, the audio, and options that are Spanish forms or sentences.
- **Fill-in-the-blank instruction.** At A1–A2 every fill-in question now shows "Choose the word that completes the sentence." above the sentence. From B1 up these keep showing only the sentence.
- **Matching at A1–A2.** Thirteen sets were rewritten, most so that the Spanish word is paired with its English meaning (for example *Ducharse ↔ To take a shower*). Grammar sets (ser forms, opposites, nationalities, irregular commands) still pair Spanish with Spanish.
- **B1 and above.** Explanations stay in Spanish, as at that level the learner is expected to read them. New matching explanations at these levels are in Spanish too, and shorter than the old ones.
- **Wrong options.** Joke options were replaced with mistakes a learner could plausibly make: the wrong tense (*Preferiré / Prefería / Prefiera* instead of *Preferiría*), the opposite meaning, or a near-miss (*2030* instead of *2050*). Options that are obviously wrong but test a literal misreading (for example *Leer saltándose una línea* for *leer entre líneas*) were kept.
- **Checks.** After the rewrite every question has an explanation, every correct answer is among its options, and every sentence-builder has matching word tiles.

## 7. Notes from carrying out step 6

- **A1–A2.** Units 1–8 now have three lessons each (80 new questions, all with English instructions and explanations). New topics: *estar* and *tener* (age, family, feelings); meals and the irregular verbs *ir*, *hacer*, *tener*; adjectives, colours and agreement; weather, months and seasons; the present perfect; comparisons; *estar* + gerund and obligations; demonstratives and possessives.
- **Unit 1 not split.** Instead of splitting Unit 1 into two units, it gained a third lesson. Splitting would have renumbered every later unit and reset learners' progress.
- **Existing learners.** The new lessons are added after each unit's Lesson 2. Learners who already passed a unit keep their progress; the new lesson simply shows as the next thing to do, and nothing after it is locked.
- **Unit 19.** Lesson 2 (legal procedure: *recurso de alzada*, *condena en costas*) is now everyday formal writing: complaints, requests and formal emails. Lesson 1 (formal and administrative language) is unchanged.
- **Unit 20** is now *Matices y Estilo* (Nuance and Style): Lesson 1 idioms, Lesson 2 register, false friends and polite hedging, Lesson 3 the ten best literature questions from the old unit (Quijote, Manrique, García Márquez, Lorca, Borges, Nobel laureates). The rest of the literature is already covered in the Culture section.
- **Unit 20 flashcards.** 30 literature cards were removed; 10 were kept with short descriptions, and 24 idiom, register and false-friend cards were added (40 → 34 cards).
- **Two matching fixes.** *u2-l2-q3* had two identical answers ("o ➔ ue" for both *dormir* and *poder*); *poder* is now *jugar* (u ➔ ue). *u5-l1-q4* also had repeated answers and now pairs each sentence with the reason for its tense.
- **Checks.** Every lesson has 10 questions, every ID is unique, every correct answer is among its options, every matching set has four different answers, and every listening question has audio text.
