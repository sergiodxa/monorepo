# ADR-014: Eras Follow the Calendar

## Status

**Accepted** - 2026-12-20

## Background

The simulation principles ask for a technology layer: buildings, vehicles and networks belong
to eras, and a building keeps its technology until renovated or replaced. Today every catalog
type is available from the founding.

## Context

Eras could arrive by the scenario's start date, by research, by imports, or a mix. Research
would add a tech tree the design does not otherwise need.

## Decision

A game starts in the era of its starting year and advances through eras as simulated time
passes; no research is required. Each era makes technologies available or unavailable, and a
building type is offered while the technologies it requires are available. Era boundaries are
scenario data, so a scenario can set its own years.

## Consequences

### Positive

- **Historical starts work**: a game founded in 1900 offers that era's buildings.
- **No tech tree**: progress needs no research system or player management.

### Negative

- **No player control over progress**: a government cannot hurry or delay an era.

## Alternatives Considered

- **Research**: player-driven progress, at the cost of a tech tree and its balance.
- **Imports**: technology arrives through trade, which needs foreign countries modelled first.
