# 0066 — Two French tools: the sentence workshop and the conjugation machine

- **Status**: Proposed
- **Date**: 2026-12-27
- **Deciders**: project owner, Claude Code session (#515)

## Context

The Bibliothèque offers two maths tools, the graphing calculator (ADR 0049) and the probability
simulator (ADR 0053). French has none, while its programme asks for the same kind of work:
manipulating. Students find the function of a group by removing, moving, replacing and framing it,
and learn conjugation by seeing how forms are built rather than by reciting tables.

These readers are minors who will take what a tool says as true. A tool that says a wrong sentence
is right, or conjugates a verb it does not know, does harm that no one sees.

## Decision

We will add two tools, under « Français » in « Les outils », each also available as a course block.

1. **Atelier de phrases** (`/explorer/phrases`, block `atelier-phrases`). The student tests the
   groups of a sentence, sees what each test showed, names the functions, and transforms the
   sentence.
2. **Machine à conjuguer** (`/explorer/conjugaison`, block `conjugaison`). A form is shown in
   pieces: stem, tense mark, person mark. Two tenses or two verbs can stand side by side, and a
   challenge hides one piece.

**Nothing is guessed.** The workshop only knows a bank of 42 sentences
(`packages/content/src/atelier/sentences.ts`), in which each group says by hand what each test does
to it. The machine only knows a closed list of 532 verbs
(`packages/content/src/conjugaison/verbs.ts`) and says so for any other. There is no language model
and no parser.

**The engines are pure** and live in `packages/content`. The pages, the course blocks, the teacher
editor and `scripts/check-content.mjs` share the same rules, so a course cannot be published with a
verb or a sentence the tools do not have.

**Tests come before names.** No message of the bench names a function; a wrong name points to the
test to try, not to the answer.

**Nothing is stored or sent**: no score, no XP, no backend call.

In a course, a tool takes the sober presentation: one panel, no animation, and no challenge for the
machine. Neither tool is printed; the instruction of the block is.

## Consequences

### Positive
- Every sentence and every form a student reads was written or checked beforehand.
- The tools answer at once and work without a session of the tutor.

### Negative / trade-offs
- Teachers choose a sentence from the bank; they cannot write their own.
- Pronominal verbs (*se laver*) are not conjugated: their agreement depends on the sentence.
- Growing the bank or the list is manual work, to be proofread. The recipe is in the header of each
  file.
- The tutor reads the instruction of a workshop block but not its sentence, which the backend does
  not have.

### Verification
- The simple forms of the 532 verbs (20,640) were compared once with the LEFFF lexicon. One form
  differs, *je peux* / *je puis*, where both are correct. The lexicon is not a dependency and is not
  in the repository.
- Every sentence the workshop can produce was printed and read. Unit tests hold the rules.

### Follow-ups
- Place the blocks in the published French chapters where they help.
- Pronominal verbs, if teachers ask for them.

## Alternatives considered

- **A language model or a parser judging any sentence** — rejected: it is sometimes wrong, and a
  student cannot tell when.
- **Rules applied to any verb typed** — rejected: a regular pattern gives a wrong form for an
  irregular verb it does not know.
- **A conjugation or lexicon library** — rejected: a new dependency that gives whole forms, not the
  pieces the tool exists to show.
- **One combined grammar tool** — rejected: two questions (« quelle fonction ? », « quelle
  forme ? ») that students meet at different moments.
