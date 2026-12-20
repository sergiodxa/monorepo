# ADR-042: Runtime Diagnostics Reported by Each System

## Status

**Implemented** - 2026-12-20

## Background

The simulation principles ask that every outcome carry a reason the player can see: why
nothing is being built, why people leave, why power falls short, where the money goes. Before
this, development returned nothing when it stalled, and the page guessed reasons from its
mirror.

## Context

Reasons are measured inside the systems that decide. They must not feed back into the rules,
or explaining the city would change it, and they must cost little enough to collect every run.

## Decision

Each system writes its own latest record through `world.report(key, value)`, the only writer
of that key, so the ownership rule for state carries over to diagnostics. Records only observe:
no rule reads them, and a test proves that reading them changes nothing. Diagnostics are
runtime only, kept outside `WorldState` and never saved; a restored world reports again as its
systems run. `simulation.diagnostics()` returns the records with sentences built from them, and
each new record reaches the page as a `diagnostics` change.

## Consequences

### Positive

- **Reasons from the source**: the page shows what a system measured, not a guess.
- **Rules stay pure**: explaining the city cannot change it.
- **Saves stay small** and free of derived data.

### Negative

- **Empty after a restore** until each system has run once: up to a month for the economy's
  record.

## Alternatives Considered

- **Saving diagnostics in `WorldState`**: present right after a restore, but saves derived
  data and invites rules to read it.
- **Deriving reasons in the page** from the mirror: no engine work, but guesses that drift
  from the rules.
