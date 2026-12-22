# German course review

Reviewed: 22 December 2026
Status: all five steps done (December 2026). Section 6 records the choices made along the way.
Source reviewed: `src/data/cms/curricula/german.json`, the version the site serves.

| | |
|---|---|
| Units | 10 (A1.1, A1.2, A2.1, A2.2, B1.1, B1.2, B2.1, B2.2, C1, C2) |
| Lessons | 40 (4 per unit, 8 questions each) |
| Questions | 320: 80 multiple choice, 80 matching, 80 fill in the blank, 40 word order, 40 listening |
| Flashcards | 400 (40 per unit) |

## Overall verdict

The German is accurate and natural, and the course is better built than Spanish was. Beginners get twice as much material (128 questions across A1–A2, against Spanish's 80). The levels follow the official CEFR sub-levels, and the flashcards are clean: one word or phrase per card, a short English meaning, a pronunciation guide and an example.

Its focus is clear: it reads like a German *integration course*. Beginners meet registration forms in A1.1; B1 covers authorities, schools and recycling; B2 covers employment law and workplace safety; C2 includes constitutional law. That suits someone moving to Germany. It is heavy for someone learning German for travel or interest.

The main problems are the same kind as in Spanish:

1. **One lesson could not be finished** because of a matching bug (now fixed for every language, section 1).
2. **Beginners can't read the instructions.** Every instruction and explanation is in German from Lesson 1.1 ("Ordnen Sie die deutschen Pronomen…").
3. **None of the 80 matching questions has an explanation.**
4. **Many wrong options are jokes**, mostly from Unit 3 onwards, so learners can find the answer without knowing German.
5. **Some matching sets give the answer away**, because the right-hand side repeats the left-hand word.

About 10 questions have a factual or wording problem (section 2).

---

## 1. Bugs (fixed)

### 1.1 A matching question blocked Lesson 4.3 (fixed for all languages)

In *de-u4-l3-q8* the left column repeats "ist…" twice and "hat…" twice. The quiz tracked matched pairs by their text, so matching one "ist…" locked both "ist…" tiles and both of their partners. The set could then never be completed, and the learner was stuck in the lesson.

**Fix:** the quiz now tracks tiles by position, and a pair counts as correct when the two tiles share text on either side. I scanned all 12 courses: this was the only set with a repeated left-hand item, but the code fix also stops it happening again. Tested in the browser: with the old code, Lesson 4.3 could not be completed; with the fix it plays through to the end.

### 1.2 Two questions shared one ID (fixed)

The word-order question in Lesson 10.2 had the ID `de-u10-l3-q4`, the same as a question in Lesson 10.3. It is now `de-u10-l2-q4`.

---

## 2. Content errors

| Question | Problem | Suggested fix |
|---|---|---|
| u10-l1-q4 | The Basic Law quote runs two sentences together: "…ist unantastbar sie zu achten…". The original has a full stop and a capital *Sie*. | "Die Würde des Menschen ist unantastbar. Sie zu achten und zu schützen ist Verpflichtung aller staatlichen Gewalt." |
| u4-l4-q5 | Gives the Minijob earnings limit as 538 €. That was the 2024 figure; it rises with the minimum wage (603 € in 2026). | Describe it as "a monthly limit linked to the minimum wage", or update the figure each year. |
| u3-l4-q7 | "Wir ___ am Samstag eine kleine Feier machen" accepts *möchten*, but *müssen* is also grammatical. | Add context that rules out *müssen*, e.g. "…machen. Ist das in Ordnung?" |
| u3-l3-q3 | "Monatskarte / Deutschlandticket = valid nationwide". An ordinary monthly ticket is local; only the Deutschlandticket is nationwide. | Split into two items or drop "bundesweit". |
| u3-l4-q4 | Teaches "Im Treppenhaus muss man Kinderwagen … abstellen", while u3-l4-q6 says the stairwell must be kept clear. | Change q4 to a rule that doesn't contradict q6. |
| u4-l1-q2, u4-l4-q7, u3-l1-q7, u5-l1-q2, u5-l4-q2, u6-l1-q2, u7-l3-q7, u8-l2-q7 | Fill-ins split a compound noun with a hyphen ("Gesundheits-___" → "Gesundheits-karte"). German writes these as one word, so the finished sentence is misspelled. | Blank the whole compound ("Gesundheitskarte") with whole-word options. |
| u10-l3-q3 | Lists "Episches Theater (Brecht)" as an epoch next to Sturm und Drang, Klassik and Romantik. It is a theatre form, not an epoch. | Use "Expressionismus" or "Exilliteratur" instead. |

---

## 3. Teaching design

### 3.1 Beginners can't read the instructions

All 128 A1–A2 questions have German instructions and German explanations, often in grammar terms ("Dativ feminin", "Verbletztstellung"). Lesson titles, oddly, are in English ("Lesson 1.1: Guten Tag!").

**Recommendation:** as in Spanish, English instructions and explanations for Units 1–4. Keep German for what is being practised: sentences, options, word tiles and audio.

### 3.2 Matching questions have no explanation

All 80 are empty, so a learner who gets one wrong is not told why.

### 3.3 Joke options

Rare in Units 1–2, common from Unit 3 onwards. Examples:

- "2-ZKB" → *2 Zentner Kohle und Briketts*, *2 Züge, Kinder und Betten*
- Validating a ticket → *Dem Busfahrer schenken*, *In der Mitte durchreißen*
- B2 exam parts → *Nur das Singen deutscher Lieder*
- Safety data sheet → *Einen Reiseführer für Chemiker*
- Proportionality principle → *Steuern müssen jedes Jahr verdoppelt werden*
- Bulky waste → *Sperrmüll muss man immer selbst verbrennen*

**Recommendation:** replace them with mistakes a learner could really make: the wrong case or article, a near-miss number, the opposite meaning.

### 3.4 Matching sets that give the answer away

The right-hand side repeats the left-hand word or labels it, so no German is needed:

- u2-l3-q3: *Hose = die Hose*, *Mantel = der Mantel*
- u4-l1-q8: *Kopf = der Kopf (maskulin)*
- u3-l2-q3: *der Tisch = auf dem Tisch*
- u5-l2-q8: *des Bürgers (maskulin) = Genitiv Singular maskulin…*
- u6-l1-q8: *den Kollegen (Akkusativ maskulin) = den ich kenne…*
- u7-l1-q8: all four answers are "-en", with the full phrase written out
- u4-l3-q3: the answers include "(hat gemacht)", "(ist gegangen)"

**Recommendation:** for article sets, put only the article on the right (*der / die / das / die (Plural)*). For the case sets, use sentences with a gap.

### 3.5 Gaps in the beginner syllabus

The A1–A2 units are thorough on shopping, housing, transport and the doctor, but some basics are missing or late:

- **Separable verbs** (*aufstehen, einkaufen, anrufen*) are never taught as a topic, though they appear from A1.
- **Telling the time** and **family** vocabulary are not covered.
- **Adjective endings** first appear at B2.1 (u7-l1-q8); they are normally taught at A2–B1.
- **Forms and authorities** come very early (A1.1, Lesson 1.3).

### 3.6 C2 literature

Lesson 10.3 is mostly literary trivia (Faust, Kafka, Brecht, author–work matching). It is one lesson of four, so less of a problem than in Spanish, but it tests general knowledge more than German.

### 3.7 Flashcards

Good overall. A few examples are definitions rather than sentences (e.g. *um den heißen Brei herumreden* → "Das heikle Kernthema meiden und Zeit schinden."), and two cards list three or more items. Minor.

---

## 4. What works well

- Accurate, idiomatic German at every level.
- Listening questions cover real situations: station announcements, the doctor, a landlord's voicemail.
- Good use of everyday formulas: *Darf es sonst noch etwas sein?*, *Kann ich ihr etwas ausrichten?*, *Mit freundlichen Grüßen* without a comma.
- The C1–C2 units teach real high-level skills: nominal style, Konjunktiv I in citations, *Funktionsverbgefüge*, register shifts.

---

## 5. Proposed plan

| Step | What | Size | Effect |
|---|---|---|---|
| 1 | Fix the matching bug and the duplicate ID | Code + data | Done |
| 2 | Fix the content errors in section 2 | German CMS file | Done |
| 3 | English instructions and explanations for A1–A2 (Units 1–4, 128 questions) | Rewrite | Done |
| 4 | Explanations for all 80 matching questions; replace joke options; fix the give-away matching sets | Rewrite | Done |
| 5 | Fill the A1–A2 gaps (separable verbs, time, family) and move adjective endings earlier | New content | Done |

Steps 2–4 changed existing content without changing the course structure. Step 5 added three lessons.

---

## 6. What was done (steps 2–5)

**Step 2: content errors.** Every item in section 2 is fixed:
- The Basic Law quote is two sentences again.
- The Minijob question no longer gives a fixed euro amount. It describes a limit linked to the minimum wage (603 € in 2026).
- The party question now ends "Ist das in Ordnung?", so only *möchten* fits.
- The Deutschlandticket now has its own item.
- The stairwell rule no longer contradicts the caretaker.
- The eight compound-noun fill-ins now blank the whole word.
- Expressionism replaces Brecht in the epochs question.

Three further errors found while rewriting:
- The Steuer-ID is not issued by the Finanzamt. The pair is now *Steuererklärung = Finanzamt*, and the explanation names the Bundeszentralamt für Steuern.
- Typo "Welcher Schutzkleidung" → "Welche Schutzkleidung".
- u6-l2-q7 accepted *ist* as well as *wäre*. Its options now have only one correct answer.

**Step 3: English for A1–A2 (Units 1–4, 128 questions).**
- **In English:** instructions, explanations, lesson descriptions and unit subtitles, plus answers that describe something rather than practise German.
- **Still German:** the sentences, word tiles, audio and German answers.
- **Fill-ins:** they now show "Choose the word that completes the sentence." above the sentence.
- **Give-away matching sets:** five were redesigned (accusative, dative, articles, participles, haben/sein). Matching now tests the grammar, not copying ("Hose = die Hose" became "Hose = die").

**Step 4: Units 5–10 (B1–C2).**
- **Explanations:** all 48 matching questions there now have one, in German to match the level. All 80 matching questions in the course now have an explanation.
- **Wrong options:** I replaced the options in 98 questions here (and 37 in Units 1–4). They now have mistakes a learner could really make, such as the right tense with the wrong person, or a similar word from the same field.
- **Audio questions:** their options now differ in one detail (a date, a number, a degree), so learners have to listen.
- **Give-away sets:** the genitive, relative-pronoun and adjective-ending sets now ask for the missing form instead of repeating "-en" four times.

**Step 5: new lessons (8 questions each, English instructions).**
- **Lesson 1.5 Meine Familie:** family words and mein, dein, sein, ihr, Ihr.
- **Lesson 2.5 Mein Tag:** telling the time (halb acht = 7:30) and separable verbs (aufstehen, anrufen, ankommen).
- **Lesson 3.5 Adjektivendungen:** endings after ein, der/die/das, and in the accusative and dative. Learners now meet them at A2 instead of first at B2 (Unit 7).

Each new lesson is the last one in its unit. Learners who have already finished a unit keep their progress, and the new lesson appears as available. The course now has 43 lessons and 344 questions.
