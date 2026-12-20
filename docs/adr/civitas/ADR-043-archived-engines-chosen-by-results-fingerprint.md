# ADR-043: Archived Engines Chosen by a Results Fingerprint

## Status

**Implemented** - 2026-12-20

## Background

A saved game must keep playing by the rules it started with, even after the engine changes.
ADR-026 asks that a save name the engine it runs on, and that every engine a save may name
stay available.

## Context

Engines have to be stored somewhere the page can load them, frozen only when the rules
actually change, and named in the save without mixing build metadata into the rules data.

## Decision

- **Storage**: each frozen engine is a bundle committed to git under
  `public/engines/<version>/worker.js`, never overwritten, listed in `config/engines.json` with
  its protocol, features and fingerprint, and served with an immutable cache.
- **When to freeze**: `sdxc run engine freeze` archives a new engine when a results fingerprint
  from canonical seeded runs changes. A change that only alters speed keeps the fingerprint and
  reaches new games at the next freeze.
- **Where the save names its engine**: the page wraps the state in an envelope,
  `{ format: 1, engine, state }`.
- **Versions** are dated (`2026.12.20`, `.2` for a second freeze that day), the scheme the
  repository uses for releases.

## Consequences

### Positive

- **Old games keep their rules**: a save runs on the exact engine it names.
- **Reviewable**: an archived engine is a file in a commit.
- **No forgotten bumps**: the fingerprint, not a person, decides when rules changed.

### Negative

- **The repository grows** by one bundle per freeze.
- **Speed-only improvements wait** for the next freeze to reach new games.

## Alternatives Considered

- **An R2 bucket for bundles**: needs a binding, an upload step and a serving route, and is not
  reviewable.
- **Rebuilding from git tags at deploy**: fragile, since every old toolchain must still build.
- **Freezing on every deploy**: piles up identical engines.
- **A hand-bumped version constant**: easy to forget, which silently changes old games.
- **A `WorldState.engine` field**: build metadata inside rules data, needing a save version for
  no rule change.
