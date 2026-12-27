# French on Brio: report and roadmap

- **Status**: accepted, in progress ([epic #515](https://github.com/BrioOrg/brio/issues/515))
- **Date**: 2026-12-26
- **Scope**: the subject _français_ for collège, from the referential to the student screens and the
  teacher editor

## 1. Summary

French can be added without a second content engine. Chapters, slides, exercises, homework,
progression and the teacher editor all work from one JSON format whose block list is open
(ADR 0004), and `francais` already exists as a subject (migration V49).

What is missing falls into five groups:

1. **Answer checking is unsafe for French.** It treats "a" and "à" as the same word.
2. **There is no literary text.** No component shows an extract, and a question loses its text as soon
   as it has its own slide.
3. **There is nothing to analyse or produce language with**: no sentence analysis, no picking words in
   a text, no typed conjugation, no rewriting.
4. **Several places assume maths**: the referential, the characters, the editor menu, the community.
5. **The content does not exist**: no skills list, no chapter plan, no texts.

**Recommendation.** Start with 6e. Lay the foundations, then prove two pilot chapters (one built
around a text, one around a language notion) before writing the rest. Every student component ships
with its teacher editor, so the catalogue and teachers always have the same tools.

## 2. What exists today

### Reusable as is

| Area            | State                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------- |
| Subject         | `francais` in the database; name, icon and `bip-rose` tint in `web/lib/matiere-style.ts` |
| Teachers        | Can already pick French and create a French course                                       |
| Blocks          | Text, callouts, steps, tables, lists, objectives, references                             |
| Exercises       | Multiple choice, short answer, tile-based fill-in, on paper                              |
| Long writing    | Teacher review with a grid and a model answer (ADR 0051), teacher courses only           |
| Around chapters | Slides, homework, library, S'entraîner, mastery per skill                                |

### Defects and gaps found

| #   | Finding                                                                                                                                             | Where                                                                   | Effect on French                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| G1  | Accents are removed before comparing, for typed answers **and** tiles. Checked by running the same steps: `a/à`, `sur/sûr`, `mange/mangé` are equal | `ShortAnswerEvaluator`, `FillBlankEvaluator`                            | A wrong answer is marked right. **Affects French courses teachers write today**   |
| G2  | The curly apostrophe `’` and the straight one `'` differ; so do `œ` and `oe`                                                                        | same                                                                    | A right answer typed on a phone can be marked wrong                               |
| G3  | The tutor's leak filter covers numeric and multiple choice only                                                                                     | `TuteurService.disclosesAnswer`                                         | Typed French answers can be given away                                            |
| G4  | For multiple choice, that filter blocks any reply containing the right choice's text                                                                | same                                                                    | If the answer is "verbe", nearly every useful reply is replaced by a generic hint |
| G5  | The tutor reads only a block's `text`, `latex`, `title` or `alt`                                                                                    | `ChapitreContentApiImpl.toBlock`                                        | It would not see a literary extract or an analysed sentence                       |
| G6  | Only figures follow an exercise onto its slide                                                                                                      | `packages/content/src/deck.ts`                                          | The text disappears when the student answers                                      |
| G7  | One hard-coded referential file; skill codes accept only maths domains, in two schemas                                                              | `ReferentielIngestor`, `docs/schema/`                                   | No French skill can be declared                                                   |
| G8  | Every subject other than maths gets the same book. Beside an exercise the default is the calculator, and the word "marché" shows a tomato           | five screens, `exercice-widget.tsx`                                     | "Il a marché" would be illustrated by a tomato                                    |
| G9  | The `image` block shows a file name, not a picture                                                                                                  | `block-renderer.tsx`                                                    | No artwork or image study                                                         |
| G10 | Written exercises in the Brio catalogue accept only a polynomial answer                                                                             | `CatalogueExercicesRediges`                                             | No writing task without a teacher                                                 |
| G11 | The community accepts maths only                                                                                                                    | `CommunauteService`, `web/lib/communaute.ts`                            | No French questions                                                               |
| G12 | Coverage script, authoring guide, chapter skill and tutor evaluations are maths only                                                                | `scripts/content-coverage.mjs`, `content/AUTHORING.md`, `evals/tuteur/` | No safety net for French content                                                  |

## 3. What the official programme asks

Read directly in the official texts: 6e, BO n°16 of 17 April 2025; cycle 4, BO n°10 of 5 March 2026.

| Level | Programme     | In force                                    |
| ----- | ------------- | ------------------------------------------- |
| 6e    | cycle 3, 2025 | now                                         |
| 5e    | cycle 4, 2026 | now                                         |
| 4e    | cycle 4, 2026 | September 2027                              |
| 3e    | cycle 4, 2026 | September 2028 (older programme until then) |

The 6e programme has six areas: reading, literary culture, writing, speaking, vocabulary, and grammar
with grammatical spelling. Points that shape the product:

- **Five literary themes in 6e**, each tied to a genre: origin stories, poetry, ruses in theatre,
  adventure, monsters.
- **Grammar is taught by manipulation**: moving, removing or replacing a group of words. This is the
  case for interactive sentence components rather than rules to read.
- **Whole works matter** (three studied and three read independently in 6e). Brio's extracts support
  that work; they do not replace it.
- **Both spellings are accepted** (1990 reform) in cycle 4. An answer key must allow both.
- **Speaking cannot be assessed on Brio** for now. We should say so rather than imply full coverage.

## 4. Course structure

Three chapter shapes, one file format, the same reader.

| Shape        | Sequence                                                                              |
| ------------ | ------------------------------------------------------------------------------------- |
| **Langue**   | Observe a few sentences → manipulate → rule → trap → practise → reuse in a short text |
| **Texte**    | Enter the text → read it → understand → analyse → literary notion → short writing     |
| **Écriture** | Look at a model → method → guided steps → draft → check with a list → hand in         |

On the 6e page, chapters are grouped under **Lire**, **Langue** and **Écrire**, instead of one long
list. This needs one optional field on a chapter; maths is unchanged.

## 5. Components

Names are provisional and will be fixed in the ADRs.

### Blocks

| Component             | Student                                                                                              | Teacher editor                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Text extract**      | Numbered lines, author, work and date, tap a word for its meaning. Prose, verse and theatre layouts  | Paste a text, choose the layout, select a word to define it, fill in the source |
| **Analysed sentence** | Coloured and named groups, agreement arrows. Reads correctly without colour and with a screen reader | Type a sentence, select words, choose their function, link two groups           |

Questions about a text gain an optional link: which extract, which lines. In slide mode the extract
stays beside the question on a computer and opens in a sheet on a phone, on the linked lines.

### Exercises

All are corrected by fixed rules, without AI.

| Component                    | Example                           | Notes                                                                                              |
| ---------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------- |
| **Strict spelling** (option) | a / à                             | On typed answers and fill-ins. Also fixes apostrophes and œ, and allows several accepted spellings |
| **Typed fill-in**            | "Nous (finir) ___"                | Today's fill-in only offers tiles                                                                  |
| **Pick in the text**         | "Touche les verbes à l'imparfait" | The student taps words; feedback separates missed from extra                                       |
| **Rewrite**                  | "Mets la phrase au pluriel"       | Compared word by word, so the student sees which word is wrong                                     |
| **Sort into groups**         | noun / verb / adjective           | Later                                                                                              |
| **Dictation**                | listen and type                   | Later; reuses the word-by-word comparison, needs audio                                             |

### Writing without a teacher

A catalogue writing task offers steps, a draft, a checklist and a model answer after handing in. The
student checks their own work. **No grade is shown, because nothing reliable produced one.** With a
teacher, the existing review flow applies. AI feedback on pupils' writing stays off, as ADR 0051
requires.

### Teacher editor as a whole

- **Menu by subject.** It already lists 16 content blocks and 6 exercise formats. In a French course,
  French tools come first and maths tools move under "Autres blocs". Nothing is removed.
- **Three starting templates**: leçon de langue, étude d'un texte, atelier d'écriture. Structure only,
  no invented content.
- **Library and homework** accept the new exercise formats.
- **Same checks before publishing** in the editor and on the server, as for current blocks.

## 6. The French character

**Proposal: an inkwell with a quill.** It reads as "French" at small size and cannot be confused with
the book, which stays the general-purpose character.

- Same family as the six existing drawings: 480 × 290, thick dark outline, same eyes, gloves and
  shadow, a file of about 3 KB.
- Violet-blue body, to stand apart from the red book, the green calculator and the pink French card.
- Alternatives: a pencil (clear, but generic across subjects) or a speech bubble (suggests chat).
- Used on the home page, Explorer, S'entraîner, the level page, the chapter list, chapter covers and
  beside exercises.
- The five "maths or book" tests become one entry per subject, so the next subject needs no code.

A theatre mask or a magnifying glass could follow, only if a screen needs one.

## 7. Roadmap

Each line is one issue and one pull request, unless marked otherwise. Size: S, M or L.

**Progress (2026-12-26).** Phase 0 and lots 1.1 to 1.4 are built. The pilot chapter (1.6) is
published and awaits a teacher's review. Lot 1.5 is partial: the leak filter covers typed and tile answers;
picked words and the French evaluation set remain, the latter needing an API key to run.
Phase 2 is built: analysed sentence (2.1, 2.2, ADR 0061), typed blanks and rewriting (2.3, 2.4, ADR 0062).
Its pilot chapter (2.5) is published, awaiting the same review.
Phase 3 is built: writing task (3.1, ADR 0063), French templates (3.2), library and homework (3.3, 3.5).
Its pilot chapter (3.4), _Raconter une aventure_, is published too.

### Phase 0 — Foundations

| Lot | Content                                                                                                      | Size | Needs                        |
| --- | ------------------------------------------------------------------------------------------------------------ | ---- | ---------------------------- |
| 0.1 | ADR: French subject, chapter shapes, text rights                                                             | S    | your decisions, §9           |
| 0.2 | **Answer checking**: strict spelling, apostrophes, œ, alternative spellings (G1, G2), with the editor option | M    | —                            |
| 0.3 | Referential for several subjects: loader, schemas, checks, coverage script (G7, G12)                         | M    | 0.1                          |
| 0.4 | 6e skills list written from the official text, and the 6e chapter plan                                       | L    | 0.3                          |
| 0.5 | Inkwell character and one character per subject (G8)                                                         | S    | your approval of the drawing |
| 0.6 | Editor menu by subject                                                                                       | S    | —                            |

**Done when** a French chapter with French skills loads locally and "a" no longer passes for "à".

### Phase 1 — Text pilot

| Lot | Content                                                                               | Size | Needs         |
| --- | ------------------------------------------------------------------------------------- | ---- | ------------- |
| 1.1 | ADR and text extract: schema, reader, print, tutor reading it (G5)                    | L    | 0.1           |
| 1.2 | Questions linked to lines, in page and slide modes (G6)                               | L    | 1.1           |
| 1.3 | Text extract editor                                                                   | M    | 1.1           |
| 1.4 | Pick in the text: correction, student screen, editor                                  | L    | 0.2           |
| 1.5 | Tutor for French: leak filter (G3, G4) and an evaluation set                          | M    | 1.1           |
| 1.6 | Pilot chapter on the monsters theme, _La Belle et la Bête_ (Mme Leprince de Beaumont) | M    | 0.4, 1.2, 1.4 |

**Done when** a student can read, look up a word, answer and return to the text on a phone without
losing their place, and a teacher can build the same chapter in the editor.

### Phase 2 — Language pilot

| Lot | Content                                     | Size | Needs           |
| --- | ------------------------------------------- | ---- | --------------- |
| 2.1 | ADR and analysed sentence: reader and tutor | L    | 0.1             |
| 2.2 | Analysed sentence editor                    | M    | 2.1             |
| 2.3 | Typed fill-in, with editor                  | M    | 0.2             |
| 2.4 | Rewrite, with editor                        | L    | 0.2             |
| 2.5 | Pilot chapter: _COD ou attribut du sujet ?_ | M    | 0.4, 2.1 to 2.3 |

**Done when** both pilots have been reviewed and the component list is confirmed or corrected.

### Phase 3 — Writing and the full teacher experience

| Lot | Content                                             | Size | Needs         |
| --- | --------------------------------------------------- | ---- | ------------- |
| 3.1 | Catalogue writing tasks with self-check (G10)       | L    | 0.1           |
| 3.2 | French course templates                             | S    | 1.3, 2.2      |
| 3.3 | New formats in the library and in homework          | M    | 1.4, 2.3, 2.4 |
| 3.4 | Pilot writing chapter: _Écrire un récit d'aventure_ | M    | 3.1           |
| 3.5 | End-to-end tests: create, publish, assign, answer   | M    | 3.3           |

### Phase 4 — Complete 6e, then open the subject

| Lot | Content                                                            | Size  | Needs       |
| --- | ------------------------------------------------------------------ | ----- | ----------- |
| 4.1 | French authoring guide and chapter-writing method (G12)            | M     | both pilots |
| 4.2 | Remaining 6e chapters, one pull request each                       | L × n | 4.1         |
| 4.3 | Lire / Langue / Écrire grouping                                    | M     | 0.1         |
| 4.4 | French in the community (G11)                                      | S     | —           |
| 4.5 | Opening check: phone, screen reader, tutor evaluation, text rights | M     | all         |

**Progress**: 4.1 (#541) and 4.3 (#540) built. 4.2: 22 chapters written and published. They cover the 57
French skills for 6e, with at least 3 exercises each. Pictures are served by the site (ADR 0065). 4.4 can start:
students can now open the subject.

**4.5, state of the opening check**:

- [x] Every chapter read on a phone screen, in reading mode, light theme.
- [x] Accessibility scan (axe) of the 22 chapters, light and dark, 320 px wide: nothing found.
- [ ] Try a chapter with a real screen reader: axe does not replace it.
- [x] Every exercise solved blind by agents that did not see the answers: 403 of the 406 graded ones
      matched. Two gaps were punctuation, which grading ignores; the third was an unclear question,
      now reworded.
- [ ] Review by a French teacher.
- [x] Tutor evaluation on French questions: 51 of 51 (#576).
- [ ] Rights on the texts and pictures, including who translated the Hesiod extract in `recits-des-origines`.

The product owner opened French on 2026-12-26, before the unchecked lines above, under the
development exception of `content/AUTHORING.md` (rule 3). They remain due before real students join.

### Phase 5 — After 6e

**5e is complete**: 64 skills, 23 chapters, year plan in
[`content/chapitres/5e/francais/README.md`](../../content/chapitres/5e/francais/README.md) (#579).
**4e is complete**: 75 skills, 26 chapters, year plan in
[`content/chapitres/4e/francais/README.md`](../../content/chapitres/4e/francais/README.md) (#581).
It follows the 2026 programme, in force in 4e in September 2027, as maths already does.
Like 6e, both are published under the development exception and still need a French teacher's review
before real students join.
**3e is written, as drafts**: 65 skills, 27 chapters, year plan in
[`content/chapitres/3e/francais/README.md`](../../content/chapitres/3e/francais/README.md) (#515).
It follows the 2020 programme, in force in 3e until September 2028. Nothing is published yet.

Sort into groups, dictation, read-aloud and artwork
(G9) come here. French brevet papers come last. The 3e chapters will need a pass when
the 3e programme changes in 2028.

### Order of work

0.2 and 0.6 can start immediately. The critical path is 0.1 → 1.1 → 1.2 → 1.6. The skills list (0.4)
is the other long item and can run in parallel.

## 8. Draft 6e chapter plan

To be confirmed in lot 0.4, once every official skill is assigned to exactly one chapter.

| Strand                | Chapters                                                                                                                                                                                                                                                                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lire** (5 or 6)     | Récits des origines · Poésie · Ruses au théâtre · Aventure · Monstres · Lire un document et une image (needs G9)                                                                                                                                                                                                                                                  |
| **Langue** (about 13) | Classes de mots · Groupe nominal, épithète, complément du nom · Pronoms · Sujet et accord · COD, COI, attribut · Compléments circonstanciels · Phrase simple et complexe · Juxtaposition, coordination, subordination · Présent et impératif · Imparfait et passé simple · Futur et conditionnel · Temps composés et participe passé · Formation et sens des mots |
| **Écrire** (3)        | Raconter · Donner son avis · Résumer et réviser son texte                                                                                                                                                                                                                                                                                                         |

Candidate texts, all by long-dead authors: Leprince de Beaumont, Perrault, Molière (_Les Fourberies de
Scapin_), Jules Verne, Marceline Desbordes-Valmore, Verlaine, the _Odyssée_ in Leconte de Lisle's
translation. Each edition still needs a rights check.

## 9. Decisions

Taken on 2026-12-26:

- **Level**: 6e first.
- **Character**: an inkwell with a quill.
- **Texts**: no restriction to the public domain for now. Every text still records its author, work and
  edition, so that rights can be reviewed before Brio opens to real students.
- **Writing without a teacher**: self-check, no grade, as recommended (ADR 0063).

Still open:

| Question                                                 | Recommendation                                 | Needed before            |
| -------------------------------------------------------- | ---------------------------------------------- | ------------------------ |
| When students see French                                 | When 6e is complete, not after the first pilot | 1.6 is published         |
| Rights on protected texts, catalogue and teacher courses | Take legal advice                              | Opening to real students |

## 10. Risks and safeguards

| Risk                                                    | Safeguard                                                                                                          |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| A literary text quoted from memory, with errors         | Copy from an identified edition, then compare with it word for word. Never generate it                             |
| An edition's modernised spelling or notes are protected | Record the edition and its terms of reuse, not just the author                                                     |
| Several correct answers marked wrong                    | Blind solving of each chapter by the reviewing agent, as in maths; keep open questions out of automatic correction |
| Stricter checking changes maths answers                 | Strict spelling is opt-in; existing answers get regression tests                                                   |
| Colour carries the meaning in sentence analysis         | Labels always visible, contrast checked, reuse of the four existing tones                                          |
| A new exercise type is half integrated                  | Checklist below                                                                                                    |
| Referential rule "one programme per level"              | Shared today by both subjects in 6e. Make it per subject in 0.3 so maths and French can diverge                    |

**Checklist for a new exercise type**: schema, server correction, hidden answer fields, the list of
gradable types, publication checks, student screen, S'entraîner label, editor, library, tutor filter,
content check, API types, test backend, end-to-end test.

ADR and migration numbers are reserved in each issue, not here (`.claude/rules/mesh-hygiene.md`).

## 11. Not verified

- The 6e skills have been read, not yet turned into codes. The chapter count is an estimate.
- Text rights are stated from general knowledge and are not legal advice.
- Defects were found by reading the code. Only G1 and G2 were also run, on a copy of the comparison
  steps.

## Sources

- [6e programme, BO n°16 of 17 April 2025](https://www.education.gouv.fr/bo/2025/Hebdo16/MENE2504620A)
  and its [French annex](https://education.gouv.fr/sites/default/files/ensel620_annexe1.pdf)
- [Cycle 4 programme, BO n°10 of 5 March 2026](https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A)
