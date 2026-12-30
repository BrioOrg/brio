# 0068 — Maps and timelines as course blocks

- **Status**: Proposed
- **Date**: 2026-12-30
- **Deciders**: Claude Code session (#588)

## Context

The programme asks students to locate places and to place periods on a timeline in nearly every
theme. The only way to show a map today is a picture: it cannot be checked, its names are not text,
it ignores the dark theme, and maps found online are rarely free to reuse. A teacher cannot make one.

## Decision

We will add two blocks to the course format, `map` and `timeline`.

**`map`.** A base map of the site (seven of them, from the world to the Nile valley) on which the
author puts `places`, `areas` and `routes`, **in longitudes and latitudes**. An `alt` is required.
- Base maps are drawn by `scripts/cartes/build.py` from Natural Earth (public domain): a coastline
  and a few rivers, one SVG of 3 to 27 kB each, coloured by our tokens.
- The world uses the Equal Earth projection, one of the four the programme names, because it keeps
  areas in proportion. Regional maps are flat grids, scaled at their middle latitude.
- **No modern border is drawn.** Ancient maps do not need them, and several are disputed.
- An area or a route carries a mark, repeated in the legend: colour never carries the meaning alone.

**`timeline`.** An axis `from`–`to` drawn to scale, with `periods` and `events`. A year before Jesus
Christ is negative and there is no year 0. The axis shows marks; names and dates are lists below it.

**No new exercise type.** A question reads the block placed just before it. The author gives letters
as marks and, on a map, `legend: false` leaves the names out of the page. The tutor is told that the
names were hidden, not what they are.

The rules are pure functions in `packages/content` (`carte/`, `frise/`), used by the reader, the
teacher editor and `check-content.mjs`. In the editor, a click on the map becomes coordinates.

## Consequences

### Positive
- A map can be proofread against an atlas, and corrected by editing two numbers.
- Same reading on a phone, in dark theme and with a screen reader.
- Teachers make maps without drawing software.

### Negative / trade-offs
- Areas are simple outlines: they show where, not an exact limit.
- A new region needs a new base map, so a run of the script and a pull request.
- The public folder `cartes/` had to be opened in the middleware, like the pictures.

### Follow-ups
- Placing a name on a map as a graded exercise, if teachers ask for it.

## Alternatives considered

- **A map library (Leaflet, MapLibre) with online tiles** — rejected: a dependency, a third-party
  service that sees minors' requests, and modern borders and towns on ancient maps.
- **d3-geo** — rejected: four projections are sixty lines, tested, that Expo can reuse.
- **Pictures of maps** — rejected as the general answer, for the reasons above; still possible with
  the `image` block (ADR 0065) for a historical map studied as a document.
