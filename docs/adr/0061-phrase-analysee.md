# 0061 — Analysed sentence block (`sentence`)

- **Status**: Accepted
- **Date**: 2026-12-26
- **Deciders**: product owner (scope); drafted by the session building epic #515

## Context

A grammar lesson shows a sentence with its groups named: « Les enfants » sujet, « mangent » verbe. Brio
could only do it with bold text or a table, which a screen reader and the tutor cannot make sense of.

## Decision

1. **One block, `sentence`.** `text` holds the sentence with its groups in brackets,
   `[Les enfants] [mangent] une pomme.`; `groups` names them in the same order, from a closed list of
   functions and word classes (`packages/content/src/sentence.ts`).
2. **The name is written under the group.** The colour only helps to spot it.
3. **An agreement is a sentence under the figure** (« mangent » s'accorde avec « Les enfants »), stored in
   `agreements: [{ group: 2, with: 1 }]`, counted from 1.
4. **The tutor reads** the sentence with each name after its group, then the agreements.
5. The same rules run in CI, in the teacher editor and on the server at publication.

## Consequences

- No migration: the block union is open (ADR 0004).
- Groups do not nest and are in one piece: « ne mange pas » is one group, and a determiner inside a
  subject is shown in a second block. A sentence cannot contain square brackets.

## Alternatives considered

- **Arrows drawn between groups** — rejected: on a phone the sentence wraps, and an arrow across lines
  crosses other words.
- **Word ranks, as in `pick-words`** — rejected: hard to write by hand, and the server would have to split
  words exactly as the web does.
