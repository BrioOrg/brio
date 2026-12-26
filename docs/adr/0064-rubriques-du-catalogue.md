# 0064 — Headings in a subject's catalogue

- **Status**: Accepted
- **Date**: 2026-12-26
- **Deciders**: grouping decided in ADR 0058; mechanism drafted by the session building epic #515

## Context

ADR 0058 lists French chapters as **Lire**, **Langue** and **Écrire**. The catalogue is one ordered
list per subject and has no notion of a group. Maths is a single list and stays one.

## Decision

1. A chapter file may state a `strand`: the French heading, shown to students as written.
2. Ingestion stores it in `contenu.chapitres.rubrique` (V54) and the catalogue returns it, null when
   absent.
3. The subject page and the training page show one heading per group, in the order the subject's
   `_index.json` introduces them. Without a strand, nothing changes on screen.
4. `check-content.mjs` holds the headings allowed per subject. It refuses a French chapter without
   one, and any other subject's chapter with one.

## Consequences

### Positive
- A new subject gets its own headings with one line in the check.

### Negative / trade-offs
- Renaming a heading means editing every chapter that carries it.

### Follow-ups
- None.

## Alternatives considered

- **Deduce the group from the skills' domain** — rejected: a reading chapter also works on vocabulary
  and writing, so the deduction would be wrong for some chapters.
- **A code and a table of labels** — rejected: a second place to keep in step for three words.
- **Compute it in the web app from the slug** — rejected: every new chapter would need a web release.
