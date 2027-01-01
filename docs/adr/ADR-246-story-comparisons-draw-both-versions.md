# ADR-246: Story Comparisons Draw Both Versions

## Status

**Accepted** - 2026-12-31

## Background

[ADR-236](./ADR-236-stories-for-remix-apps.md) gave every view its states as stories, and a command
that takes their pictures. A change to a shared component can move any of almost three thousand
stories, and looking at each one to find the few that moved is not practical.

## Context

Two usual answers were considered: keep a snapshot of each story's HTML and CSS, or keep a picture of
each and fail a test when it stops matching.

- An HTML snapshot changes with every rename of a class and says nothing of how the view looks. The
  habit it teaches is to update it without reading it.
- A stored picture belongs to the machine that took it. Fonts and antialiasing differ between a Mac
  and CI, and thousands of binary files would enter the repository and change in every redesign.

## Decision

`sdxc-stories diff <ref>` draws the stories of the working copy and of another version on the same
machine, and reports the ones that look different.

- **The other version** is the commit the work split from `<ref>`, in a temporary Git worktree with
  its own packages installed. Files Git ignores are copied from the working copy, so generated code is
  the same in both. Package scripts do not run.
- **Only what can differ is drawn.** Each story is summed up as its HTML and every file its page can
  load. Two equal sums are one picture, so a browser opens for the rest alone.
- **What moves by itself is held.** The clock stops at one moment on the server and in the page,
  animations, videos and text cursors rest at their start, and a doubtful difference is drawn again:
  every one when there are few, and up to three times one under 1% of its picture, since Chrome does
  not draw every pixel the same twice.
- **A file leaves stories out** with `export const skipDiff`.
- **It is a report.** It exits `0` whatever changed, and `1` only when a story does not render.
- **CI runs it for each workspace with stories**, in a job of its own, against the pull request's
  base or the commit `main` was at. The page and its pictures are an artifact of the job.
- **Tests stay in test files.** A story holds no assertions; `mountStory` from `@sdxc/stories/test`
  mounts one in a browser test.

## Consequences

### Positive

- No picture is stored, reviewed in Git or updated by hand.
- Comparing the 810 stories of `@sdxc/ui` takes about 15 seconds when none changed, and 30 when 17
  did.

### Negative

- A change to the theme or to the config's CSS draws every story twice.
- The first comparison with a version whose packages are not in Bun's cache has to download them.
- A story is drawn every time when its file has a frame that reads its address, as an island can ask
  for any address.

### Neutral

- Nothing fails by itself when a view changes: someone has to read the report.

## Alternatives Considered

### 1. HTML and CSS snapshots

Rejected: noisy, and a passing one does not mean the view looks the same.

### 2. Pictures in the repository

Rejected: they fit one machine, and make the repository grow with every redesign.

### 3. Assertions inside a story

Rejected: the stories page would need a test runner, and Vitest already has one with a browser.

## References

- [ADR-236: Stories for Remix Apps](./ADR-236-stories-for-remix-apps.md)
