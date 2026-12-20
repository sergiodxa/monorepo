# ADR-007: Buenos Aires as the Default Scenario

## Status

**Implemented** - 2026-12-20

## Background

The game needs a concrete starting country to exercise territories, governments and powers. A
federal country with an autonomous capital tests the model's hardest cases.

## Context

Argentina is federal: the nation, 23 provinces and the Ciudad Autónoma de Buenos Aires, a
capital with provincial-level powers. Provinces divide into partidos or departamentos, which
the first slice has no use for.

## Decision

`ARGENTINA` in `scenario.ts` defines the world, Argentina, the Provincia de Buenos Aires, the
Ciudad Autónoma de Buenos Aires (the mapped, playable territory) and the Área Metropolitana de
Buenos Aires. The player governs the city; the nation is the funder and keeps policing and
ports; commuter rail belongs to a joint authority of the city and the province. Partidos are
left out until a scenario maps more than one municipality.

## Consequences

### Positive

- **Real structure**: an autonomous capital beside a province exercises the power model.

### Negative

- **Partial geography**: one province and no partidos; other provinces arrive with multi-city
  play.

## Alternatives Considered

- **A fictional country**: neutral, but loses the design's origin in a real federal structure.
- **Modelling every partido now**: faithful, but adds territories nothing simulates.
