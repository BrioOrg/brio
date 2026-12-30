# History-geography on Brio: report and roadmap

- **Status**: in progress ([epic #588](https://github.com/BrioOrg/brio/issues/588))
- **Date**: 2026-12-30
- **Scope**: the subject _histoire-géographie_ for collège, from the referential to the student screens
  and the teacher editor. Same method as French ([roadmap](francais.md)).

## 1. Summary

French (epic #515) paid most of the bill: several referentials, headings in a subject, extracts with
line numbers, pictures to study, writing tasks, one character per subject. What history-geography
adds is a way to show **where** and **when**: a course cannot be written without maps and timelines.

**Recommendation, applied here.** Write 6e first, on the 2026 programme. Build two blocks (map,
timeline) with their teacher editors, two tools students can play with, then the whole year.

## 2. What existed and what was missing

| Need                                     | State before                                                                       | Answer                                                                       |
| ---------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Subject, tint                            | In the database since V49                                                          | Reused                                                                       |
| Skills list                              | None                                                                               | `content/referentiel/histoire-geographie-college.json`, 67 skills (ADR 0067) |
| Headings                                 | Mechanism built (ADR 0064)                                                         | **Histoire**, **Géographie**                                                 |
| Character                                | The generic book                                                                   | A globe                                                                      |
| Texts, pictures, charts, tables, writing | Built for French and maths                                                         | Reused                                                                       |
| Maps                                     | None: a picture file per map would be neither checkable nor readable in dark theme | Block `map` (ADR 0068)                                                       |
| Timelines                                | None                                                                               | Block `timeline` (ADR 0068)                                                  |
| Tools                                    | None for this subject                                                              | Projections and years (ADR 0069)                                             |
| Editor menu, templates                   | Maths and French only                                                              | One list per subject                                                         |

## 3. The official programme

| Level      | Programme                                                                     | In force       | Brio        |
| ---------- | ----------------------------------------------------------------------------- | -------------- | ----------- |
| 6e         | Cycle 3, arrêté of 22 April 2026, BO n°22 of 28 May 2026, annexe 4            | September 2027 | Written now |
| 5e, 4e, 3e | Cycle 4, being rewritten: a draft was put out for consultation in spring 2026 | not published  | Waiting     |

Writing 6e on the 2026 text rather than the one it replaces follows the choice already made for 4e in
maths and French: chapters are written once. **Until September 2027, 6e classes still follow the 2020
programme**: Celtic worlds, demographic dynamics and projections are new, and part of the older
programme (Rome, the beginnings of Christianity, the Silk Road) is not covered here.

EMC is a separate subject (`emc`) and is not part of this work.

### Points of the official text we did not follow to the letter

- It dates the end of Antiquity to « 395/476 av. J.-C. ». These dates are after Jesus Christ.
- It lists the Gobi among the hot deserts. Its winters are very cold; the chapter says so.

## 4. Course structure

| Shape          | Sequence                                                                               |
| -------------- | -------------------------------------------------------------------------------------- |
| **Histoire**   | Place in time and space → meet the actors → study a source → explain → practise → tell |
| **Géographie** | Locate → describe a landscape → explain → compare → practise                           |

A question that reads a map or a timeline puts the block just before the exercise, with letters
instead of names; slides keep the two together. No new exercise type was needed.

## 5. Lots

| Lot | Content                                                             | State                               |
| --- | ------------------------------------------------------------------- | ----------------------------------- |
| 0.1 | ADR 0067, referential, headings, globe character                    | ✅                                  |
| 0.2 | Editor menu and templates for the subject                           | ✅                                  |
| 1.1 | Map block: base maps, reader, tutor text, checks, editor (ADR 0068) | ✅                                  |
| 1.2 | Timeline block: same (ADR 0068)                                     | ✅                                  |
| 2.1 | Tool « Le planisphère » (ADR 0069)                                  | ✅                                  |
| 2.2 | Tool « La frise du temps » (ADR 0069)                               | ✅                                  |
| 3.1 | Authoring guide and chapter-writing method                          | ✅                                  |
| 3.2 | 6e: 12 history chapters, 10 geography chapters                      | ✅                                  |
| 4   | Opening check, below                                                | partly                              |
| 5   | 5e, 4e, 3e                                                          | waits for the new cycle 4 programme |

Year plan: [`content/chapitres/6e/histoire-geographie/README.md`](../../content/chapitres/6e/histoire-geographie/README.md).

**Lot 4, state of the opening check**:

- [x] Exercises solved blind by agents that did not see the answers: all 309 graded ones of the first
      draft matched. The review led to many corrections of facts, dates and wording; the 30 exercises it
      changed were solved blind again and matched. Two questions rewritten after that (the Congo basin,
      the wine amphorae) were only checked by their author.
- [x] Quoted texts compared word for word with the Wikisource edition named under each of them.
- [x] Every map, timeline and picture looked at on a phone screen, next to its text alternative.
- [x] Accessibility scan (axe) of the 22 chapters and the two tools, light and dark: nothing found. No
      sideways scrolling at 320 px.
- [ ] Review by a history-geography teacher. Facts and dates were checked by agents from what they know,
      not against a reference work.
- [ ] Try a chapter with a real screen reader: axe does not replace it.
- [ ] Tutor evaluation on history-geography questions (needs an API key, ADR 0015).
- [ ] Rights on the pictures and texts, one by one. Each credit names the author and the free licence
      given on Wikimedia Commons.

The chapters are published under the development exception of `content/AUTHORING.md` (rule 3). The
unchecked lines remain due before real students join.

## 6. Later

- Tools as course blocks, as the French ones are.
- Placing names on a blank map or events on a frieze as a graded exercise. It needs a new exercise
  type, so a decision, and an equivalent for keyboard and screen reader users.
- Repères of the brevet and past papers, with 3e.

## Sources

- 6e programme: arrêté of 22 April 2026, BO n°22 of 28 May 2026, annexe 4, read in the
  [copy hosted by Les Clionautes](https://www.clionautes.org/wp-content/uploads/clionautes/2026/08/annexe-4-programme-d-histoire-geographie-cycle-3-516779.pdf)
- Base maps: [Natural Earth](https://www.naturalearthdata.com/), public domain
- Each chapter credits its texts, pictures and figures
