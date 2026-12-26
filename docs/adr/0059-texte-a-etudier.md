# 0059 — Text extract block and questions linked to a text

- **Status**: Accepted
- **Date**: 2026-12-26
- **Deciders**: product owner (scope); drafted by the session building epic #515

## Context

A French lesson starts from a text. Brio had no block for one: a text pasted in `prose` blocks has no
source, no numbering, no explained words, and is out of reach once the student is on a question.

## Decision

1. **One block, `extract`**, with three layouts: prose, verse, theatre. Author and work are required.
2. **Passages are numbered, not printed lines.** A passage is a paragraph, a verse or a reply. A printed
   line moves with the width of the screen, so « ligne 12 » would be wrong on a phone.
3. **Explained words** are listed once in `glossary` and marked wherever they appear. The meaning opens
   under the passage; on paper the list is printed after the text.
4. **A question points at a text** with `about: { extract, from?, to? }`, on any exercise type. The student
   opens the text over the question, in both reading modes and in S'entraîner.
5. **The tutor reads** the source, the numbered passages and the glossary.
6. Rules live in `packages/content/src/extract.ts`, shared by CI and the teacher editor. The server
   checks at publication that a link names a text and passages the document has.

## Consequences

### Positive
- Works on every exercise type, with no change to correction.
- No migration: the block union is open (ADR 0004).

### Negative / trade-offs
- Prose is cited by paragraph, less precise than the line numbers of a textbook. A long paragraph can
  be split into two passages.
- An exercise saved alone in the teacher's library loses its text; publication then reports the link.

## Alternatives considered

- **Printed line numbers** — rejected: false on most screens.
- **The text copied inside each question** — rejected: repeated, and it drifts from the original.
- **The text always beside the question on a computer** — deferred: worth trying after the pilot.
