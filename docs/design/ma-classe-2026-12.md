# Ma classe redesign — 14 December 2026

The class overview now separates homework from its discussion widget. “Mes cours” opens
`/ma-classe/cours`, the selected class's library, instead of repeating course previews
under homework. The library groups its cards by subject. A shared subject badge, icon and colored rail connect
homework with the matching library cards. Unknown or inaccessible sources remain neutral
with “Matière non précisée”; the title is never used to guess a subject. The former salon URL still works.
Class, school, year, deadlines and exercise counts use separate text groups instead of
middle-dot separators. Course breadcrumbs and unavailable-course exits use “Mes cours”.

The salon has a yellow header with its own chat icon, an independently scrolling thread and a
full-viewport mode. Redundant class-name and refresh instructions have been removed.
Verified teacher messages use a mint background and the “chalkboard-teacher” icon,
with an accessible “Professeur” label and no visible role badge. The redundant single-item
“Ma classe” breadcrumb is omitted from all three class-space views. Expanding it
preserves the mounted composer and its draft. The native modal dialog contains keyboard
focus; Escape and “Réduire” restore the inline widget and focus its expand control.
Message reporting portals into the salon so it remains accessible in the modal top layer.
Switching class resets the composer to prevent sending a draft to the wrong class.
Scrolling new messages does not scroll the surrounding homework page.

## Navigation tradeoff

A course without an associated homework now takes three clicks from Accueil:
Ma classe → Mes cours → course, instead of the former two-click course preview.
The user explicitly chose the dedicated class library. A homework's linked content is
still directly accessible from its card. The static route graph can see a homework
link to a course but cannot distinguish it from a general library entry; the three-click
no-homework journey is therefore measured explicitly in Playwright. No static budget
has been raised to conceal this accepted tradeoff. The existing class selector continues to scope
homework, the library and the salon.

## Homework priority and feedback

Unfinished homework is ordered by deadline, with invalid dates kept last and no punitive
late-state styling. Upload controls are native `details` disclosures, closed initially;
the file input, pending request and upload receipts stay mounted when closed.

A “Corrections disponibles” shortcut appears only for corrected submissions in the selected
class and leads to a dedicated section. The student's own `note` and `appreciation` are
returned by the existing homework endpoint. No grading scale is assumed and no unread or
“new” state is invented. Submitted but uncorrected work remains in “Terminés”.

Future improvements should be driven by realistic library sizes (subject filter and title
search) and mobile navigation needs (a jump link to the salon for long homework lists).

## Research consulted

Sources checked on 14 December 2026. These are established interaction principles,
not a claim that a particular visual trend is inherently better.

- [NN/g: Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
  supports moving secondary controls away from the initial task view.
- [NN/g: Card View vs. List View (2025)](https://www.youtube.com/watch?v=3Zl_ZWuMetQ)
  is a current comparison to consult when evaluating library density.
- [NN/g: Cards — UI-Component Definition](https://www.nngroup.com/articles/cards-component/)
  explains grouping and cautions that lists can be easier to scan.
- [Dashboard Design Patterns](https://dashboarddesignpatterns.github.io/patterns.html)
  describes independent components, details on demand and screen-space tradeoffs.
- [W3C: Modal Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
  defines focus containment, Escape dismissal and restoring focus.
- [W3C: Native HTML Dialog Technique](https://www.w3.org/WAI/WCAG22/Techniques/html/H102)
  documents native dialog focus and modal behavior.

No dependency or design token changes are needed. The additive `estEnseignant` message
field is derived from the author’s teaching membership in this class. Backend, OpenAPI,
Zod and the fake backend agree on it. The client treats a missing flag as false for
compatibility with an older server. Teacher identity is never guessed from display names.
The homework DTO also exposes the existing submission’s optional `note` and `appreciation`.
Only source-subject metadata is passed into the overview; no course list is displayed there.

## Validation

- 80 targeted web tests and 16 backend checks pass (including module boundaries and the
  real OpenAPI contract comparison against PostgreSQL via Testcontainers).
- 50 desktop/mobile journey tests pass; eight viewport-specific cases are intentionally skipped.
- The first iteration was checked at 360, 768 and 1280 px in both themes.
  The updated subject colors and salon were captured at all three widths and compared
  against the `/design` reference.
- ESLint, the token-drift check and the blocking contract-drift check pass.
- The full TypeScript check remains blocked by existing errors in unrelated test files.
  No diagnostic points to a file changed for this redesign.
