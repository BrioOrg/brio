# 0069 — Two history-geography tools: the world map and the timeline

- **Status**: Proposed
- **Date**: 2026-12-30
- **Deciders**: Claude Code session (#588)

## Context

Maths and French have two tools each in the Bibliothèque (ADR 0049, 0053, 0066). The 6e programme
opens history with « Se repérer dans le temps » and geography with « Je me repère à la surface de la
Terre »: comparing projections, writing centuries, counting across the birth of Jesus Christ. Each is
easier to understand by trying than by reading, and useful all year.

## Decision

We will add two tools under « Histoire-géographie » in « Les outils ».

1. **Le planisphère** (`/explorer/planisphere`). The world in the four projections the programme
   names. The student picks two regions and compares their true sizes with those the map gives, shows
   or hides the main lines, and can be asked to name a line, a continent or an ocean.
2. **La frise du temps** (`/explorer/frise`). A year, before or after Jesus Christ, gives its century,
   its millennium and its period, with the rule that was applied, and its place on a frieze. A second
   mode counts the years between two dates. A challenge asks for the century of a year.

**Everything is computed**, by the engines of ADR 0068, which the course blocks share. Nothing is
stored or sent: no score, no XP, no backend call. Areas are measured on the outlines we draw, and
shown as rounded ratios.

## Consequences

### Positive
- « Pourquoi le Groenland parait-il aussi grand que l’Afrique ? » is answered by a gesture.
- A chapter and a tool cannot disagree: they run the same code.

### Negative / trade-offs
- The outlines of the world (27 kB) are downloaded by the page of the tool.
- Lambert's projection is drawn for the northern hemisphere only, as it opens out southwards.

### Follow-ups
- Offer them as course blocks, as the French tools are, if teachers want to place them.

## Alternatives considered

- **A 3D globe to spin** — deferred: attractive, but the programme's question is what happens when the
  globe is laid flat.
- **A quiz on countries and capitals** — rejected: not in the 6e programme.
- **One tool** — rejected: two unrelated questions.
