# 0067 — History-geography as a subject

- **Status**: Proposed
- **Date**: 2026-12-30
- **Deciders**: project owner (opening the subject), Claude Code session (#588)

## Context

`histoire-geographie` exists in the database (V49) with a name, a tint and an icon, but no skills, no
chapter and no character. French (ADR 0058) showed the path for a second subject. Two programmes
could ground 6e: the one of 2020, in force until summer 2027, and the one of the arrêté of
22 April 2026, in force in 6e from September 2027.

## Decision

1. **6e first, on the 2026 programme** (`cycle3-2026`), written once and ahead of its date, as 4e was.
2. **One subject, two referential domains**: `his` (histoire) and `gph` (géographie), added to the
   grammar of ADR 0009. `geo` was taken by geometry.
3. **Two headings** in the catalogue: « Histoire », « Géographie » (ADR 0064). They are required.
4. **EMC stays apart**: it is its own subject in the database and has its own programme.
5. **5e, 4e and 3e wait** for the new cycle 4 programme, whose draft was under consultation in 2026.
   **Amended on 2026-12-31 (#592)**: 5e is written on the programme of 2020 (`cycle4-2020`), in force
   today, as French 3e was. The new text was still unpublished on that date and nobody can say when
   5e classes will follow it. Its draft changes geography most: once it is published, 5e is compared
   with it, chapter by chapter.
   **Amended on 2027-01-01 (#594)**: 4e follows, on the same text and for the same reasons.
   **Amended on 2027-01-01 (#597)**: 3e follows too. The new text had gone before the Conseil supérieur
   de l'éducation but was still unpublished, and a new programme usually reaches 3e last.
6. **Facts are sourced.** A chapter names the edition of its texts, the author and licence of its
   pictures, and the producer and year of its figures. A date historians only know roughly says so.
   What is a belief or a story (myths, the Bible) is presented as what people believed or told.
7. **The character is a globe**, `bip-globe.svg`.

## Consequences

### Positive
- The next programme change does not touch 6e.
- The editor, the skill picker and the coverage script tell the subject's skills from the others'.

### Negative / trade-offs
- Until September 2027 a 6e class follows another programme: some chapters are ahead of it, and Rome
  and the beginnings of Christianity are missing.
- Population figures age. They are dated in the text and must be refreshed every few years.

### Follow-ups
- Review by a history-geography teacher before real students join.
- Compare 5e, 4e and 3e with the new cycle 4 programme once it is published.
- Brevet past papers.

## Alternatives considered

- **The 2020 programme for 6e** — rejected: twenty-two chapters to rewrite within a year.
- **Two subjects, history and geography** — rejected: one teacher, one timetable line and one
  programme cover both.
- **One domain `hg`** — rejected: mastery per domain would mix dates and landscapes.
