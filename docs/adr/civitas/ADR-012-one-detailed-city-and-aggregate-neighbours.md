# ADR-012: One Detailed City, Other Cities as Aggregate Units

## Status

**Accepted** - 2026-12-20

## Background

The roadmap reaches multi-city, provincial and national play. Simulating every municipality
tile by tile would multiply the cost of the simulation and the size of a save.

## Context

The engine simulates one mapped municipality in detail. The question was whether later stages
add several detailed maps, detail by distance, or one detailed city among aggregate neighbours.

## Decision

Only the city the player controls is simulated in detail, on its tile map. Every other city is
one aggregate unit, with cohorts, accounts, capacities and links but no tiles, shown as a
single marker on a province- or country-level map. Provincial and national play operate on
those units and the networks between them.

## Consequences

### Positive

- **Bounded cost**: one tile map, whatever the country's size.
- **One model for scale**: cohort demographics and accounts already work without tiles.

### Negative

- **Uneven detail**: a neighbouring city's districts, roads and buildings are invisible.

## Alternatives Considered

- **Several detailed maps**: rich, but cost and save size grow with every city.
- **Detail by distance from the player**: smooth, but complex to keep consistent as the player
  moves.
