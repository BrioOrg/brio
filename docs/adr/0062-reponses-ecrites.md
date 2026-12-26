# 0062 — Typed blanks (`typed-blank`) and rewritten sentences (`rewrite`)

- **Status**: Accepted
- **Date**: 2026-12-26
- **Deciders**: product owner (scope); drafted by the session building epic #515

## Context

Conjugation and agreement are learned by writing. Brio's fill-in offers tiles, so the answer is on the
screen, and a short answer only says right or wrong about a whole sentence.

## Decision

1. **`typed-blank`**: a `template` with `{}` markers; `expected` lists, for each blank, its accepted
   spellings (`[["finissons"], ["clé", "clef"]]`).
2. **`rewrite`**: a `source` sentence to transform; `expected` lists the accepted sentences.
3. `expected` is already a correction field: it never reaches a student.
4. **Accents always count**, capitals only if `caseSensitive`. The punctuation around words never counts.
   The phone's spelling correction is switched off in these fields.
5. **Feedback covers what the student wrote**: each blank, or each word of the sentence compared with the
   closest accepted one, is right or to be corrected. Missing words are announced, never named or counted.
6. After « Réessayer » the student's text is kept, to be corrected rather than typed again.
7. The tutor reads the sentence of these exercises and of `pick-words` with their prompt. Its leak filter
   covers their expected answers as it does for typed answers.

## Consequences

- No migration: the exercise types are open (ADR 0004).
- An exercise on punctuation (« transforme en question ») cannot rely on the question mark: the words
  themselves must change.
- Every correct variant has to be listed by the author.

## Alternatives considered

- **An option on `fill-blank` and `short-answer`** — rejected: `bank` is required there, and `expected`
  would have two shapes under one name.
- **Correction by AI** — rejected: ADR 0051 keeps it off for pupils' writing.
