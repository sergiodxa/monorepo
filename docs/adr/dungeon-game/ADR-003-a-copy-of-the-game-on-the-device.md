# ADR-003: A Copy of the Game on the Device

## Status

**Accepted** - 2026-12-24

## Background

The game runs in the browser and keeps its playthroughs there, but opening it needed a connection. From
the home screen of a tablet, in a car or on a plane, it did not open at all.

## Context

A cached game must never keep a player on an old version: a deploy has to reach everybody the next time
they open it. A copy with files of two builds would not run.

## Decision

- The page keeps the copy (`app/services/play/offline.ts`), once per build. The files go in first and the
  page last, so a copy with a page is always whole.
- `public/service-worker.js` only serves. The page comes from the server first, and from the latest whole
  copy when the server fails or takes more than four seconds. Files under `/assets/` come from the
  copy first, since their names change with their content.
- The build writes `offline.json` with every script, the threads' included. The name of the build comes
  only from `data-version` in the page: Vite reads its configuration more than once, so each half of a
  build can name itself differently.
- The wiki, its pictures and `/version` always go to the server.

## Consequences

### Positive

- The game opens and plays with no connection, music included.
- Opening it with a connection is still enough to have the latest version.

### Negative

- Every new version is downloaded whole on the first visit after it.
- With a slow connection, the previous version may open; the title says when there is a later one.

### Neutral

- The worker's file changes only when how it serves changes, and not with each build.
