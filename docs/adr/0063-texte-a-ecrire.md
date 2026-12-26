# 0063 — Writing task a student checks alone (`writing`)

- **Status**: Accepted
- **Date**: 2026-12-26
- **Deciders**: product owner (scope); drafted by the session building epic #515

## Context

Learning to write takes writing. The written exercises of ADR 0051 need a teacher's review, an AI
review, or an answer a rule can check; in the Brio catalogue only polynomial answers qualify. A
student working alone therefore has no writing task, only `paper`, which offers no guidance.

## Decision

1. A new exercise type, `writing`: a `prompt`, optional `steps`, a `checklist` (two to eight points)
   and a `solution`, which is an **example** text.
2. The student writes in the page, says they are done, rereads with the checklist, then may open the
   example. The text stays editable throughout.
3. **No verdict, no grade, no XP.** No rule can judge the text, so the screen never seems to. The type
   is absent from `TypesCorrigeables`, like `paper`, and does not count toward a teacher course's
   completion. In the catalogue it does (ADR 0022): two self-checked exercises at most per chapter.
4. **The text never leaves the browser.** It is kept in the tab's `sessionStorage`, under the account's
   ID, so that a reload does not lose it, and erased at logout. The screen tells the student to copy it
   out to keep it.
5. All fields are meant for the student: none is a correction field.
6. **Not in the exercise library.** A teacher who assigns writing wants to read it: that is the written
   exercise of ADR 0051, with its review.
7. No AI feedback: ADR 0051 §6 excludes it for open writing.

## Alternatives considered

- **Saving the text on the server.** It would survive a change of device, but means storing minors'
  personal writing, with its retention and access rules, for a text nobody is meant to read. To be
  reconsidered if students ask to find their texts again.
- **`localStorage`.** It would outlive the tab, on school computers shared by several students.
- **Extending ADR 0051's catalogue exercises.** They are submissions, with versions and a correction
  mode; this has neither.

## Consequences

- No migration: exercise types are open (ADR 0004).
- Mastery of the writing skills is not measured by this type. Chapters measure what can be: choosing a
  better sentence, ordering, spotting a tense.
- Closing the tab loses the text.
