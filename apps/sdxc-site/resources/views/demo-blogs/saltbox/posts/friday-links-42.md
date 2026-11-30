---
title: "Friday links #42"
description: Pipelines and cancellation, how EXPLAIN reads, and the systemd page I have bookmarked longest.
kind: notes
date: "2026-11-27"
tags: [go, postgres, linux]
---

A short one, it was a long week:

- [Go concurrency patterns: pipelines and cancellation](https://go.dev/blog/pipelines). Old, and still the best walk-through of closing a done channel to stop every stage at once.
- [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html). If you only ever skim plans, read the part on how row estimates multiply up a nested loop.
- [systemd.service](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html). The page I have had bookmarked longest; `Type=notify` is worth the five lines it takes to support.

See you in two weeks.
