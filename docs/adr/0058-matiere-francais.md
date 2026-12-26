# 0058 — French as a second subject

- **Status**: Accepted
- **Date**: 2026-12-26
- **Deciders**: product owner (scope, level, character, texts); drafted by the session building epic #515

## Context

Brio's catalogue is maths only. A French course is built around texts, sentences and writing, not
around figures and calculations. The analysis is in `docs/roadmaps/francais.md`.

## Decision

1. **One format.** French chapters use the same document, reader, slides and correction as maths. What
   is missing is added as new blocks and exercise types, usable in any subject.
2. **Three chapter shapes**, as an authoring convention and not a schema type: *Langue*, *Texte*,
   *Écriture*. They are grouped for students as **Lire**, **Langue** and **Écrire**.
3. **Skills** follow ADR 0009 with five French domains: `lec`, `cul`, `ecr`, `voc`, `gra`. Speaking,
   reading fluency and handwriting are left out: Brio can neither train nor assess them.
4. **Every text states its source**: author, work and date, plus the edition or translator when known.
   For now texts are not limited to the public domain. Rights are reviewed before Brio opens to real
   students; the recorded source is what makes that review possible.
5. **Correction is deterministic.** No AI grades a French answer, and no grade is shown for writing that
   nobody has read.
6. **French chapters stay in draft** until the subject is ready to open: one published chapter is
   enough to make the subject appear to every student of the level. *Update: opened on 2026-12-26 by
   the product owner; review by a teacher and text rights remain due before real students join.*

## Consequences

### Positive
- Teachers' courses and the catalogue share the same tools from the start.
- The next subject needs a referential file and a character, not a new code path.

### Negative / trade-offs
- The rights review is deferred, not avoided: a protected text may have to be removed later.
- The domain list lives in two schemas and a script, and is extended for each subject.

### Follow-ups
- Text extract and linked questions (#522, #523), analysed sentence, writing tasks.
- Rights review before opening to real students.

## Alternatives considered

- **A separate French format** — rejected: two readers, two editors and two corrections to maintain.
- **Public domain only** — set aside by the product owner while Brio has no real students.
- **AI correction of answers** — rejected: see ADR 0012 and ADR 0051.
