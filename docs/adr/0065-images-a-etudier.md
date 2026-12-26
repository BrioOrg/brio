# 0065 — Pictures to study

- **Status**: Accepted
- **Date**: 2026-12-26
- **Deciders**: product owner (scope); drafted by the session building epic #515

## Context

The `image` block existed in the schema but showed a file name. Four French skills for 6e are about
reading a document or a picture, so they had no chapter.

## Decision

1. **Catalogue pictures are files of the web app**, `web/public/images/<chapter>/<name>.webp`. They go
   through the same review as the chapter and need no storage service.
2. **An asset is never an outside address.** Any other value shows the description instead: a student's
   browser, often a minor's, must not call a third party.
3. **Every picture has a description, a credit and its dimensions.** The credit names the author, where
   the original is kept and the licence. CI checks the file, its size (300 kB at most) and the credit.
4. **Only free pictures**: public domain or an open licence, taken from the institution that says so.
5. **A question points at a picture** with `about: { image }`, as it does at a text (ADR 0059). It opens
   over the question, at full size, so a detail can be read on a phone.
6. **The tutor reads** the description, the caption and the credit. It does not see the picture.
7. `image` stays forbidden for mathematics, where figures are declarative (ADR 0013).

## Consequences

### Positive

- No new service, no migration, and pictures ship with the deployment.

### Negative / trade-offs

- The repository and the web image grow with each picture.
- A mobile app will have to load pictures from the site's address.
- Teachers cannot add their own pictures: that needs storage, moderation and a rights notice.

## Alternatives considered

- **Links to museum sites** — rejected: third-party calls, and links that die.
- **Storage in the backend** — deferred until teachers can upload pictures.
