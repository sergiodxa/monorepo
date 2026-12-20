# ADR-006: Territories Separate from Governments and Their Powers

## Status

**Implemented** - 2026-12-20

## Background

The game must play a municipality, a province, a country or all of them, and model federal
and unitary countries, autonomous capitals and shared authorities with the same engine.

## Context

Treating "the city" as both a place and its ruler makes it impossible to express a capital
governed by the nation, a metropolitan area with no government of its own, or a responsibility
two governments share.

## Decision

- **A territory is a place**: `{ id, kind, name, parent, bounds? }`, a tree with free `kind`
  labels.
- **A government is an actor** with a `jurisdiction`, a list of `powers`, an account and tax
  rates; the player's government is one of them.
- **A power** (`taxation`, `urban-planning`, `transportation`, `infrastructure`, `education`,
  `healthcare`, `public-spending`, `foreign-policy`, `regulation`, `policing`, `ports`,
  `commuter-rail`) is what a command requires.
- **A joint authority** is a government with `members` who exercise its powers together; the
  Autoridad Metropolitana de Transporte Ferroviario holds `commuter-rail` for the city and the
  province.

Every command checks its actor's power, jurisdiction bounds and funds.

## Consequences

### Positive

- **Constitutions are data**: a country's division of powers is a scenario edit.
- **One command path** for the player and simulated governments.

### Negative

- **Joint commands are unbuilt**: no command uses a joint authority yet; members will decide
  by majority ([ADR-013](./ADR-013-joint-authorities-decide-by-majority.md)).

## Alternatives Considered

- **A fixed level hierarchy (nation, province, city)**: simpler, but cannot express autonomous
  capitals or shared authorities.
