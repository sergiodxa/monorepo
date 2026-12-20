# Decisions and status

Every part of Civitas, classified by how settled it is, as the simulation principles ask.
Decision records live in [`docs/adr/civitas/`](../../../docs/adr/civitas/); a consequential,
hard-to-reverse choice gets one, with its alternatives, before it is adopted.

## Confirmed requirements

What the user has set as binding for the project.

- The simulation principles: emergent behaviour from mechanisms, policy neutrality,
  observability, accounting invariants, scenarios, performance, saves, headless experiments,
  accessible gameplay, geography, land, technology, resilience, institutions, system
  boundaries, content extensibility and decision records —
  [simulation-principles.md](./design/simulation-principles.md).
- The design of each system — [national infrastructure](./design/national-infrastructure.md),
  [healthcare](./design/healthcare-system.md), [education](./design/education-system.md),
  [architecture and buildings](./design/architecture-and-buildings.md).
- Play runs in the browser with local persistence, with no server or account —
  [ADR-001](../../../docs/adr/civitas/ADR-001-engine-as-a-portable-typescript-service.md).
- The same seed and commands produce the same world —
  [ADR-003](../../../docs/adr/civitas/ADR-003-seeded-random-stream-per-system.md).
- Saves are versioned and migrate forward —
  [ADR-008](../../../docs/adr/civitas/ADR-008-save-versions-and-migrations.md).
- Argentina, played as the Ciudad Autónoma de Buenos Aires, is the default scenario —
  [ADR-007](../../../docs/adr/civitas/ADR-007-buenos-aires-default-scenario.md).

## Implemented mechanics

What the engine does today, detailed in [simulation-rules.md](./simulation-rules.md).

- Engine, host and renderer split; worker protocol — [architecture.md](./architecture.md),
  [ADR-001](../../../docs/adr/civitas/ADR-001-engine-as-a-portable-typescript-service.md).
- Plain-JSON state with chunked tile layers —
  [ADR-002](../../../docs/adr/civitas/ADR-002-plain-json-world-state-with-chunked-layers.md).
- Per-system random streams and counter ids —
  [ADR-003](../../../docs/adr/civitas/ADR-003-seeded-random-stream-per-system.md).
- Fixed system order with intervals; 360-day calendar —
  [ADR-004](../../../docs/adr/civitas/ADR-004-fixed-system-order-and-calendar.md).
- Territories, governments, powers and the commuter-rail joint authority —
  [world-model.md](./world-model.md),
  [ADR-006](../../../docs/adr/civitas/ADR-006-territories-governments-and-powers.md).
- Commands with plan and apply; private development from measured demand; cohort
  demographics; weekly migration; monthly economy of transfers; rent per dwelling area;
  spending from disposable income — [simulation-rules.md](./simulation-rules.md).

## Temporary simplifications

Choices made to ship the first slice, each with a planned replacement.

- Electricity and water flow along road components —
  [ADR-005](../../../docs/adr/civitas/ADR-005-utilities-along-road-components.md).
- Elevation in one byte at 2 m steps (0–510 m) —
  [ADR-009](../../../docs/adr/civitas/ADR-009-one-byte-elevation-in-two-metre-steps.md).
- Money as floats until integer centavos land —
  [ADR-010](../../../docs/adr/civitas/ADR-010-integer-money-in-centavos.md).
- Schools and clinics as government-placed buildings with flat capacities — [roadmap](./roadmap.md).
- The external market as one unbounded account; one mapped municipality; no partidos —
  [roadmap](./roadmap.md).
- Migration's quality and tax multipliers and the founding labour pool —
  [gaps](./roadmap.md#gaps-against-the-principles).

## Proposed future features

Planned work, staged in the [roadmap](./roadmap.md); none of it is a requirement until decided.

- The stages of national-infrastructure.md §19, from utility networks to aggregate foreign
  countries.
- The preferred models for healthcare, education and buildings.
- Diagnostics, metric history, benchmarks, policy branching and pre-developed scenarios —
  [gaps](./roadmap.md#gaps-against-the-principles).

## Open design questions

Undecided, and each needs the user's answer before it becomes a decision record.

1. Do land parcels and ownership replace zoning as the land model, or sit beside it, with
   zoning as a regulation over parcels?
2. How do technology eras gate the catalog: by scenario start date, by research, by imports, or
   a mix, and does a building type exist per era or carry technology options?
3. Can the player act as the national government outside sandbox mode, and with which
   institutional constraints?
4. How is cross-municipality simulation scoped: several detailed maps, one detailed city
   among aggregate neighbours, or detail by distance from the player's territory?
5. How do members of a joint authority decide: unanimity, weighted votes, or the funder's say?
6. Who owns a developer's building once built: the developer, households who buy dwellings,
   or a landlord class, and does rent flow to it?
7. Should simulated governments act on their own (taxing, investing, regulating) in the first
   multi-city stage, or stay inert funders until institutions exist?
8. Is the external market the long-term model for the rest of the world, or a placeholder until
   aggregate foreign countries replace it entirely?
9. What replaces migration's quality and tax multipliers: a regional comparison of
   disposable income and service access, a household choice model, or both?
10. Is elevation's ceiling raised by a 16-bit layer or by a per-scenario step?
