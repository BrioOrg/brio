# 0060 — Picking words in a text (`pick-words`)

- **Status**: Accepted
- **Date**: 2026-12-26
- **Deciders**: product owner (scope); drafted by the session building epic #515

## Context

« Trouve les verbes », « relève les mots de la peur »: the most common French exercise had no
auto-corrected form. A multiple choice gives the candidates away, a typed answer fails on spelling.

## Decision

1. A new `exerciseType`, `pick-words`: a plain-text `passage` and `expected`, the ranks of the words to
   find. `expected` is already a correction field, so it never reaches a student.
2. **The split into words is part of the content format**: `packages/content/src/words.ts` is the only
   place that does it. Changing it would change the answers of existing exercises. An elided word
   (« l’ ») and a pronoun after a hyphen (« dit-elle ») are words of their own; « arc-en-ciel » is one.
3. The answer is right only when the picked words are exactly the expected ones.
4. **Feedback covers the picked words only**: right or extra. When words are missing the student is told
   so, never which or how many (the T0 rule of the other types).
5. The server compares ranks and does not split text. CI and the editor check that each rank exists.

## Consequences

- No migration: the block and exercise types are open (ADR 0004).
- A group of words is picked word by word.
- The tutor's leak filter does not cover this type: the ranks it stores do not say the words.

## Alternatives considered

- **Storing the words themselves** — rejected: « la » may appear three times with two natures.
- **Marks inside the text** — rejected: the served text would hold the answer.
