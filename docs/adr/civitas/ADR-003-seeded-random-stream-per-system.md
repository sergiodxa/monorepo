# ADR-003: A Seeded Random Stream per System

## Status

**Implemented** - 2026-12-20

## Background

Development picks types and sites, migration and demographics round fractional people, and
terrain generation draws noise. Policy comparison, reproducible bugs and save/restore all
require the same inputs to produce the same world.

## Context

A single shared generator makes every draw depend on every earlier draw: adding one call in
migration would change which sites development picks, so an unrelated change shifts the whole
run.

## Decision

`world.random(name)` returns a `SeededRandom` (`@sdxc/random`) seeded from the world seed and
the stream's name, created on first use. Each system draws only from the stream named after it
(`development`, `migration`, `demographics`), and terrain from `terrain`. Every stream's state is
saved in `WorldState.random`, sorted by name, and restored with it. Ids come from a counter in
the state (`world.nextId`), and the engine reads time only from `world.data.time`.

## Consequences

### Positive

- **Isolation**: extra draws in one system leave every other system's sequence unchanged.
- **Exact resume**: a restored save continues with the same draws it would have made.
- **Comparable branches**: two policies from one save differ only where the policy acts.

### Negative

- **Discipline**: `Math.random`, `Date.now` and `crypto` are banned from the engine, which review
  has to enforce.

## Alternatives Considered

- **One world generator**: simpler, but any change reshuffles every later draw.
- **Fresh randomness per run**: varied games, but no reproducibility or comparison.
