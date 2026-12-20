# ADR-005: Electricity and Water Along Road Components

## Status

**Implemented** - 2026-12-20 (a temporary simplification)

## Background

The first playable city needs electricity and water with capacity, so that plants, imports and
demand matter. The design asks for distinct utility networks with their own lines, pipes,
substations and losses.

## Context

Separate networks need their own placement tools, rendering and graph solver. The prototype
already has a road graph, and in a new town utility lines usually follow the streets.

## Decision

Each 4-connected road component is one grid for both utilities. A building joins the
lowest-numbered component touching its footprint's edges. Producers on a component pool their
output, the component the regional highway enters through adds the regional import capacity,
and every consumer gets `min(1, supply / demand)` of its demand. Water pumps scale by their own
electricity service. Jurisdiction plays no part: flows cross territory lines freely.

## Consequences

### Positive

- **No extra tools**: laying a street extends power and water.
- **Real capacity**: shortages, imports and isolated neighbourhoods all appear.

### Negative

- **Unrealistic coupling**: a road cut also cuts power and water, and a utility cannot run where
  no road does.
- **No losses, line capacity or substations.**

## Alternatives Considered

- **Separate network layers from the start**: faithful, but delays the first playable slice.
- **City-wide pools**: simplest, but location and connection stop mattering.

## Notes

To be replaced by distinct utility networks (roadmap stage 1). Systems read service through
`building.service`, so the replacement changes the utilities system only.
