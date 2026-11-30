---
title: "Friday links #41"
description: Routing in the standard library, the garbage collector guide, and the WAL settings I keep looking up.
kind: notes
date: "2026-11-13"
tags: [go, postgres]
---

Three things I read this week and one I reread:

- [Routing enhancements for Go 1.22](https://go.dev/blog/routing-enhancements). Methods and wildcards in `http.ServeMux` mean the last router dependency in two of my services can go.
- [A guide to the Go garbage collector](https://go.dev/doc/gc-guide). The section on `GOMEMLIMIT` is the clearest explanation of why a container's memory limit and the GC should know about each other.
- [Write-ahead log settings](https://www.postgresql.org/docs/current/runtime-config-wal.html). The reread: `wal_compression` is off by default, and turning it on halved the WAL a write-heavy table produced.

Anything I should read for the next one? The comments are open.
