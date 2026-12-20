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
- Headless benchmarks (`sdxc run bench`) and experiments that compare variants from one cloned
  start (`sdxc run experiment`) — [README](../README.md).
- Money as whole centavos, rounded half to even where charged —
  [ADR-010](../../../docs/adr/civitas/ADR-010-integer-money-in-centavos.md).

## Temporary simplifications

Choices made to ship the first slice, each with a planned replacement.

- Electricity and water flow along road components, until the networks of
  [ADR-023](../../../docs/adr/civitas/ADR-023-utility-networks-of-their-own.md) replace them —
  [ADR-005](../../../docs/adr/civitas/ADR-005-utilities-along-road-components.md).
- Elevation in one byte at 2 m steps (0–510 m) —
  [ADR-009](../../../docs/adr/civitas/ADR-009-one-byte-elevation-in-two-metre-steps.md).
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
- Diagnostics, metric history and pre-developed scenarios —
  [gaps](./roadmap.md#gaps-against-the-principles).
- **Proposed**: parcels as rectangles, leases with premiums and ground rent, market rents and
  developers who bid a parcel's residual value —
  [ADR-015](../../../docs/adr/civitas/ADR-015-parcels-leases-and-a-land-market.md).
- **Proposed**: technologies as data that enable or improve building types, eras as a scenario
  table by year, and each building keeping its technology until renovated or replaced —
  [ADR-016](../../../docs/adr/civitas/ADR-016-technologies-as-data-kept-by-each-building.md).
- **Proposed**: every piece of state has one owner, a tick runs in phases (declare, allocate,
  settle, respond) with same-tick requests, and tests fail on import cycles and cross-writes —
  [ADR-025](../../../docs/adr/civitas/ADR-025-system-ownership-and-tick-phases.md).
- **Proposed**: content as JSON packs with stable ids, versioned schemas, deterministic load
  order and explicit overrides, recorded in each save, and no code from a pack —
  [ADR-026](../../../docs/adr/civitas/ADR-026-data-content-packs-without-code.md).
- **Proposed**: scenarios that start developed, from scripted, generated or stored openings
  applied in a founding mode paid by booked founding capital —
  [ADR-027](../../../docs/adr/civitas/ADR-027-scenarios-that-start-developed.md).
- **Proposed**: condition that wears with age and load and lowers capacity, maintenance budgets
  and backlogs, failures scheduled as seeded events, repair crews, backup power, reserve
  margins and emergency imports —
  [ADR-018](../../../docs/adr/civitas/ADR-018-condition-maintenance-and-scheduled-failures.md).
- **Proposed**: game modes as switched institutional mechanisms, with sandbox unconstrained and
  one institutional check in the command path —
  [ADR-028](../../../docs/adr/civitas/ADR-028-game-modes-switch-institutional-mechanisms-on.md);
  approval measured from outcomes residents experience, chambers and bills, elections and
  terms, constitutional reform, autonomy and administrative capacity from staff —
  [ADR-029](../../../docs/adr/civitas/ADR-029-institutions-as-configurable-mechanisms.md);
  policies as catalog data over mechanism keys —
  [ADR-030](../../../docs/adr/civitas/ADR-030-policies-and-laws-as-data.md); tax assignment
  by kind, revenue sharing such as coparticipación, loans and agreements —
  [ADR-031](../../../docs/adr/civitas/ADR-031-fiscal-federalism-transfers-and-public-debt.md);
  aggregate cities, links and flows across borders, and simulated governments acting by
  explained rules —
  [ADR-032](../../../docs/adr/civitas/ADR-032-aggregate-regions-and-flows-across-borders.md).
- **Proposed**: transport and mobility. Roads as a saved segment graph with lanes,
  speed, owner, tolls and per-segment condition, and bridges, ramps and tunnels as decks
  off the ground — [ADR-019](../../../docs/adr/civitas/ADR-019-roads-as-a-segment-graph.md); weekly trip demand
  by purpose, mode choice and congested assignment, with accessibility reaching land, firms
  and migration only through travel cost —
  [ADR-020](../../../docs/adr/civitas/ADR-020-accessibility-trip-demand-and-congested-assignment.md); bus
  and commuter rail lines with frequency, fleets, fares and operating cost, rail through the
  joint authority, and development near stations through the land market —
  [ADR-021](../../../docs/adr/civitas/ADR-021-buses-and-commuter-rail-as-transit-lines.md); goods in
  tonnes through market endpoints and the port as a gateway with capacity —
  [ADR-022](../../../docs/adr/civitas/ADR-022-freight-endpoints-and-the-port-gateway.md); electricity and
  water on networks of their own, laid along new streets by default —
  [ADR-023](../../../docs/adr/civitas/ADR-023-utility-networks-of-their-own.md); and, for stage 6, vehicle
  fleets, electrification and progressive inspection —
  [ADR-024](../../../docs/adr/civitas/ADR-024-vehicle-fleets-electrification-and-progressive-inspection.md).
- **Accepted**: schools and hospitals as providers spanning buildings with their own accounts,
  and a population and labour market by qualification —
  [ADR-033](../../../docs/adr/civitas/ADR-033-providers-across-buildings-and-qualified-workforce.md); education as cohorts by grade,
  score band and track, with seats from rooms and teachers and funding, progression and
  scholarships as policies —
  [ADR-034](../../../docs/adr/civitas/ADR-034-education-cohorts-providers-and-skills.md); healthcare as care
  episodes by age, capacity from modules and staff, referrals, claims with private insurance
  first and recoverable advances —
  [ADR-035](../../../docs/adr/civitas/ADR-035-healthcare-demand-capacity-and-claims.md).
- **Proposed**: geography, climate and environment. A monthly climate drawn around each
  scenario's normals that drives solar output, cooling and water demand, river flow and
  recharge, with lumped aquifers that wells draw down —
  [ADR-036](../../../docs/adr/civitas/ADR-036-seasonal-climate-and-water-sources.md); a soil layer
  for foundations, drainage and crops, and resource deposits as finite stocks found by survey —
  [ADR-037](../../../docs/adr/civitas/ADR-037-soil-layer-and-finite-resource-deposits.md); storms,
  sudestada surges, heat waves and windstorms as seeded events, with floods ponding in drainage
  basins and damage through asset condition —
  [ADR-038](../../../docs/adr/civitas/ADR-038-floods-and-hazards-as-seeded-events.md); emissions
  as building and road data, spread as derived air and noise fields and reaching health, homes
  and rents only through their owners' models —
  [ADR-039](../../../docs/adr/civitas/ADR-039-emissions-spread-as-derived-fields.md); and sewers,
  treatment, on-site sanitation and drains as a utility with capacity —
  [ADR-040](../../../docs/adr/civitas/ADR-040-sanitation-and-stormwater-as-a-utility.md).

## Settled design answers

Questions the user has answered; each shapes the planned work in the [roadmap](./roadmap.md).

- **Land**: parcels and zoning work together. A holder may own or lease a parcel, and zoning
  limits what it may build. The government owns the land and sells or rents the right to use a
  parcel or dwelling for a limited number of years, in the manner of Singapore's leasehold
  system — [ADR-011](../../../docs/adr/civitas/ADR-011-government-owned-land-leased-on-parcels-under-zoning.md).
- **Scale**: only the player's city is simulated in detail; other cities are aggregate units
  shown as one marker on province- and country-level maps —
  [ADR-012](../../../docs/adr/civitas/ADR-012-one-detailed-city-and-aggregate-neighbours.md).
- **Joint authorities** decide by majority of their members, like a congress, and the chamber's
  leader breaks a tie —
  [ADR-013](../../../docs/adr/civitas/ADR-013-joint-authorities-decide-by-majority.md).
- **Technology**: a game starts in the era of its starting year and advances with time, with no
  research; eras make technologies available or not, and building types require the
  technologies they use — [ADR-014](../../../docs/adr/civitas/ADR-014-eras-follow-the-calendar.md).
- **Leases**: the nation sets lease terms as a configurable policy. A lease renews
  automatically at expiry unless the government has plans for the land (a rezoning, a
  reservation or a planned public work), and then the land returns to the government. A holder
  may resell a lease freely for its remaining term —
  [ADR-015](../../../docs/adr/civitas/ADR-015-parcels-leases-and-a-land-market.md).
- **Simulated governments** grow from passive funders to rule-based and then strategic actors,
  and aggregate cities grow by their own conditions, unevenly —
  [ADR-017](../../../docs/adr/civitas/ADR-017-simulated-governments-grow-from-passive-to-strategic.md).
- **National play**: the player can act as the national government outside sandbox mode,
  under the institutional rules of that mode.
- **The external market** is a placeholder until a better simulation of foreign countries
  replaces it.
- **Migration** will combine a regional comparison of income and services with a household
  choice model, replacing today's quality and tax multipliers.
- **Engine structure** follows the recommendations of the records that propose it; the user
  decides product and player experience only. Systems own their state and run in phases, and
  the tick divides an hour
  ([ADR-025](../../../docs/adr/civitas/ADR-025-system-ownership-and-tick-phases.md)). Saves
  record their content packs, and a pack overrides only the packs it requires
  ([ADR-026](../../../docs/adr/civitas/ADR-026-data-content-packs-without-code.md)). Developed
  starts come from openings in a founding mode or stored states, paid by booked founding
  capital ([ADR-027](../../../docs/adr/civitas/ADR-027-scenarios-that-start-developed.md)).
- **Changed rules and saves**: when a game update or a content pack changes the rules a save
  was played with, the player chooses on loading between continuing with the new rules and
  keeping the old version —
  [ADR-026](../../../docs/adr/civitas/ADR-026-data-content-packs-without-code.md).
- **Starts**: a new game offers the empty map and a developed Buenos Aires side by side, and a
  developed start comes with the scenario's full budget and the city already standing —
  [ADR-027](../../../docs/adr/civitas/ADR-027-scenarios-that-start-developed.md).
- **Scenario editor**: a player feature; players make scenarios and share them as files once
  content packs import — [ADR-027](../../../docs/adr/civitas/ADR-027-scenarios-that-start-developed.md).
- **Education and healthcare**: new Buenos Aires games start with the preferred models
  (private providers, per-student payments, strict progression, national exams, merit
  scholarships, universal public insurance with private insurance paying first, recoverable
  advances), with every alternative kept as a policy. The player governs provision through
  policy, contracts and subsidies; the government holding the power pays; skills reach the
  economy through jobs and wages; untreated urgent care adds deaths; and advances are
  interest-free, capped at 10% of disposable income and written off after ten years —
  [ADR-033](../../../docs/adr/civitas/ADR-033-providers-across-buildings-and-qualified-workforce.md#settled-defaults).

## Open design questions

Undecided, and each needs the user's answer before it becomes a decision record.

1. Is elevation's 510 m ceiling raised by a 16-bit layer or by a per-scenario step size?
2. Are parcels rectangles, any shape on a parcel-id layer, or polygons; and are land premiums
   set by tender against a reserve or by posted prices —
   [ADR-015](../../../docs/adr/civitas/ADR-015-parcels-leases-and-a-land-market.md#notes)?
3. Do technologies enable and improve building types and stay recorded on each building, and
   may a new era retire old technology from new construction —
   [ADR-016](../../../docs/adr/civitas/ADR-016-technologies-as-data-kept-by-each-building.md#notes)?
4. Does wear lower capacity as well as raise the chance of failure, who repairs (built depots,
   contracted crews or both), does preventive maintenance start fully funded, and is backup
   power built into critical buildings or placed beside them —
   [ADR-018](../../../docs/adr/civitas/ADR-018-condition-maintenance-and-scheduled-failures.md#notes)?
5. When the player's bloc loses an election, does the game end, continue in sandbox, or continue
   in opposition; is approval measured per age band against adapting expectations; and do
   opposition blocs vote by an approval threshold —
   [ADR-029](../../../docs/adr/civitas/ADR-029-institutions-as-configurable-mechanisms.md#notes)?
6. Do new Buenos Aires games use Argentina's tax split, with the nation levying income tax and
   sharing it through coparticipación —
   [ADR-031](../../../docs/adr/civitas/ADR-031-fiscal-federalism-transfers-and-public-debt.md#notes)?
7. Which aggregate units does the province hold with no partidos, and may simulated governments
   act on the player's map with the powers they hold there —
   [ADR-032](../../../docs/adr/civitas/ADR-032-aggregate-regions-and-flows-across-borders.md#notes)?
8. Are roads saved as a segment graph with condition per segment, does traffic use a fixed
   number of averaging iterations, do new streets lay power and water by default, and do
   export prices fall as the city sells more —
   [ADR-019](../../../docs/adr/civitas/ADR-019-roads-as-a-segment-graph.md#notes),
   [ADR-020](../../../docs/adr/civitas/ADR-020-accessibility-trip-demand-and-congested-assignment.md#notes),
   [ADR-022](../../../docs/adr/civitas/ADR-022-freight-endpoints-and-the-port-gateway.md#notes),
   [ADR-023](../../../docs/adr/civitas/ADR-023-utility-networks-of-their-own.md#notes)?
9. Is weather drawn monthly around the normals, and is each aquifer one bucket; do farms
   appear on the city map and are deposits hidden until surveyed; are floods seeded events
   ponding in basins, on by default; do pollution and noise reach health and homes or are they
   reported only; and are sewers gravity networks under a building code by density —
   [ADR-036](../../../docs/adr/civitas/ADR-036-seasonal-climate-and-water-sources.md#notes),
   [ADR-037](../../../docs/adr/civitas/ADR-037-soil-layer-and-finite-resource-deposits.md#notes),
   [ADR-038](../../../docs/adr/civitas/ADR-038-floods-and-hazards-as-seeded-events.md#notes),
   [ADR-039](../../../docs/adr/civitas/ADR-039-emissions-spread-as-derived-fields.md#notes),
   [ADR-040](../../../docs/adr/civitas/ADR-040-sanitation-and-stormwater-as-a-utility.md#notes)?
