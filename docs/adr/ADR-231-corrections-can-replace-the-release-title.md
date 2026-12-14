# ADR-231: A Correction Can Replace the Release Title

## Status

**Accepted** - 2026-12-14

## Background

A published release note is corrected forward, never by rewriting history: a new commit carries a
`Release-Note-For: <sha>` trailer and the replacement note as its body
([ADR-140](./ADR-140-commit-bodies-are-release-notes.md)). The GitHub Release prints each commit's
title linked to the commit ([ADR-194](./ADR-194-github-release-notes-are-linked-titles.md)), and a
correction could replace only the body. A commit that went out with another commit's subject, as
happened when two agents wrote messages to one shared file, kept that wrong title on the release
page and in `sdxc upgrade`'s changelog, and the correction itself showed up as an extra line.

## Decision

- A correction may add a `Release-Title: <summary>` trailer next to `Release-Note-For`. The summary
  replaces the corrected commit's title wherever release tooling prints it: the GitHub Release and
  the `changelog.jsonl` `@sdxc/kit` ships. Without the trailer, a correction keeps the title.
- Several corrections apply in order: the latest body wins, and the latest `Release-Title` wins.
- On the GitHub Release, a correction of a commit in the same release folds into that commit's line
  instead of adding its own; a correction of a commit from an earlier release keeps its line.
- `Release-Title` means nothing on a commit without `Release-Note-For`.

## Consequences

- A wrong subject is fixed with one empty commit and no history rewrite.
- Agents write each commit message through a heredoc or a path of their own, never a shared file.
