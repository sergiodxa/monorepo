# ADR-008: Save Versions and Forward Migrations

## Status

**Implemented** - 2026-12-20

## Background

Saves live in visitors' browsers, and the engine's state shape changes as mechanics arrive:
rent priced per dwelling, spending that follows income, elevation in metres.

## Context

A save that fails to load loses a player's city. The engine cannot reach saves to rewrite them,
so every old shape must stay loadable.

## Decision

`WorldState.version` names the shape. Each previous shape keeps a type (`WorldStateV1`,
`WorldStateV2`…), and `migrateState` in `world.ts` migrates a save forward one version at a
time before `World.fromJSON` reads it. A change to the saved shape bumps the version and adds
its migration in the same change. A migration that has no faithful mapping uses the current
default (version 1's per-resident rent becomes the default rent per m²), and says so in its
JSDoc. Derived structures are rebuilt on restore rather than migrated.

## Consequences

### Positive

- **Every save keeps loading**, from any earlier version.
- **Each change is local**: a migration covers one step.

### Negative

- **Old types accumulate** in `types.ts`.
- **Some values reset to defaults** when an old concept has no equivalent.

## Alternatives Considered

- **Discarding incompatible saves**: simpler, but loses players' cities.
- **Schema-less loading with fallbacks everywhere**: no versions, but every reader handles every
  shape.
