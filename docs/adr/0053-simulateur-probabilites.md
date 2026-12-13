# 0053 — Probability simulator: exact model, configurable objects, animated stage

- **Status**: Proposed
- **Date**: 2026-12-13
- **Deciders**: Pierce Broudin

## Context

The probability simulator (#467) ran batches of 10, 100 or 1 000 trials on three fixed
experiments (a fair coin, a die, an urn of 3 red and 2 blue balls) and filled a table. The
cycle 4 programme asks for more: compare frequency and probability as the number of trials grows,
reason on events, on two-step experiments (tree, double-entry table), and on objects that are not
fair. The page had not moved to Bip either. #484 makes it a complete tool in Explorer.

## Decision

We will keep the simulator a client-only tool, with a pure model in `web/lib/probabilites/` and
nothing sent to or stored by the backend.

1. **Objects are integer weights.** A coin, a die, an urn or a wheel is a list of weights from 0
   to 9, one per face, ball colour (2 to 4) or sector (2 to 6). A loaded die and an urn are the
   same shape; a wheel's sector angles follow its weights.
2. **Probabilities are exact fractions** (`fraction.ts`), reduced, shown with KaTeX and read as
   `1/6` by a screen reader, with the percentage beside them. A weight of 0 gives an impossible
   outcome, shown with probability 0, not hidden.
3. **One or two steps.** Two steps multiply along the path; an urn drawn twice is with or without
   replacement; two dice are read by their sum or as a pair. An elementary outcome is a key
   (`i`, or `i × n + j`); what the student reads (a face, a pair, a sum) gathers keys.
4. **An event is a set of outcomes** the student ticks, or a shortcut (nombre pair, somme égale
   à 7…). Its probability is the sum of theirs.
5. **The history keeps every trial** (one `Uint16` per trial, at most 100 000), so the
   convergence curve of any event can be redrawn when the event changes. The curve is sampled at
   no more than 240 points.
6. **Randomness is injectable** (`Rng`); `Math.random` in the page, a seeded generator
   (`rngGraine`) in tests.
7. **Two presentations.** In Explorer (`/explorer/probabilites`), the playful Bip one: object
   cards, settings, an animated stage, an automatic run. In a course (`simulateur-probabilites`
   block), the Focus one, unchanged in what a teacher sets (coin, die, urn of #467), with the event
   and the convergence but no motion.
8. **Motion follows `docs/design/MOTION.md`** with existing tokens only: transform and opacity,
   no overshoot, nothing idle, any press ends it, reduced motion shows the result at once. The
   result is written under the object from the start of the animation.

## Consequences

### Positive

- Everything the screen shows comes from the trials the student drew or from exact arithmetic on
  the weights they set: nothing invented, nothing stored.
- The model has no framework import, so the Expo app can reuse it.

### Negative / trade-offs

- A teacher cannot yet set a loaded die, an urn of their own or a two-step experiment in a course.
- 100 000 trials is a hard cap; the page says so and offers a reset.

### Follow-ups

- Teacher configuration of the new objects in the course editor (#484, out of scope).

## Alternatives considered

- **Decimal probabilities** — rejected: the programme writes probabilities as fractions, and
  `0,1666…` hides that 1/6 is exact.
- **Only counts, no history** — rejected: the convergence curve of an event chosen after the
  trials could not be drawn.
- **A charting library** — rejected: two small SVG charts do not justify a new dependency.
