# Roadmap

Civitas grows from one playable city into a world simulation: countries, provinces and
municipalities governed by autonomous actors, with cohort demographics, migration, one
accounting model, infrastructure networks with capacity, and legislation as rules.

The design comes from four specifications in [`design/`](./design/), which are the source of
truth for where the game goes:

- [National infrastructure, regional development and mobility](./design/national-infrastructure.md)
- [Healthcare system and healthcare infrastructure](./design/healthcare-system.md)
- [Education system and educational infrastructure](./design/education-system.md)
- [Architecture, buildings and urban development](./design/architecture-and-buildings.md)

This page orders that design into stages and records, for each system, what the prototype has,
what comes next, and the policy model the specifications prefer. Everything beyond the built
base stage is **planned**. Every preferred policy is one configuration among several, so the
game can compare it against alternatives rather than assume it wins.

## Stages

The stages follow the staged implementation in national-infrastructure.md §19. Each stage stays
usable with the simple top-down renderer: data, graphs, labels and diagnostic overlays come
before detailed graphics.

| Stage | Scope                                                                                                                                       | Status  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Base  | One city with external road, electricity, water and market links; zones, buildings, population, employment, simple capacity, public finance | Built   |
| 1     | Connected utility networks and demand-driven service expansion                                                                              | Planned |
| 2     | Roads, basic accessibility, logistics and external service providers                                                                        | Planned |
| 3     | Multiple municipalities and different jurisdictional rules                                                                                  | Planned |
| 4     | Intercity transport, regional markets and regional generation                                                                               | Planned |
| 5     | National infrastructure, autonomous governments and long-term capital planning                                                              | Planned |
| 6     | Detailed vehicle, charging, rail, telecommunications and institutional simulation                                                           | Planned |
| 7     | Aggregated foreign nations, cross-border trade, migration and infrastructure agreements                                                     | Planned |

Two capabilities cut across the stages:

- **Policy comparison by branching** (§18): duplicate a save, apply different policies, run
  several years headlessly and compare the indicators. The engine's determinism makes the
  branches differ only by policy. _Planned._
- **Game modes** (§2): municipal, provincial, national and sandbox, where the player governs one
  level and autonomous governments use the same commands under their own laws, budgets and
  powers. The player can govern the nation outside sandbox mode, under that mode's
  institutional rules. Only the player's city is simulated in detail; other cities are aggregate
  units on the province or country map. A federally administered capital, such as the Ciudad
  Autónoma de Buenos Aires, is directly controlled while other municipalities develop
  organically. _Planned_; proposed in
  [ADR-028](../../../docs/adr/civitas/ADR-028-game-modes-switch-institutional-mechanisms-on.md)
  to [ADR-032](../../../docs/adr/civitas/ADR-032-aggregate-regions-and-flows-across-borders.md).

## Infrastructure and mobility

**The prototype has** a regional highway entering from the map's west edge; streets the player
lays; electricity and water distributed along road components with local plants and capped
regional imports; aggregate external endpoints for jobs, industrial exports and investment; and
developers that only commit load the network can carry. Jurisdiction gates commands, never
physical flows, as §18 asks.

**Next:**

- Utility networks of their own (lines, pipes, substations) with losses, separate from roads.
  _Stage 1, planned._
- Wastewater, stormwater and waste collection that affect habitability and health (§12).
  _Stage 1, planned._
- Roads as graphs with capacity, lanes, condition, travel time and maintenance; trips between
  homes, jobs and services; logistics to external providers (§4). _Stage 2, planned._
- **Proposed** design for transport and mobility: a saved road segment graph with
  structures, weekly congested assignment, bus and commuter rail lines, freight through
  market endpoints and the port, separate utility networks and, later, fleets —
  [ADR-019](../../../docs/adr/civitas/ADR-019-roads-as-a-segment-graph.md) to
  [ADR-024](../../../docs/adr/civitas/ADR-024-vehicle-fleets-electrification-and-progressive-inspection.md).
  The smallest playable slice is roads with lanes and a congestion overlay.
- Other municipalities as aggregate units beside the detailed player city, linked by roads
  and utility links with capacity, each with its own rules (§2–§3; [ADR-012](../../../docs/adr/civitas/ADR-012-one-detailed-city-and-aggregate-neighbours.md)).
  _Stage 3, planned._
- Intercity rail and bus, regional markets and central plants serving several cities (§7, §10).
  _Stage 4, planned._
- A national motorway standard with tolls, concessions and roadside services; national master
  plans with phases and budgets (§1, §4–§5, §17). _Stage 5, planned._
- Electric vehicles and charging as load on the grid, and the **progressive vehicle-inspection
  policy**: inspections that grow more frequent with a vehicle's age, so households renew
  fleets voluntarily instead of facing an age ban (§11). _Stage 6, planned._
- Telecoms (shared backbone, mobile, last mile) and data centres with real compute demand,
  power, cooling and workforce (§13–§14). _Stage 6, planned._
- Airports and ports as trade, travel and migration gateways; aggregate foreign countries
  replacing the external market (§9, §16). _Stage 7, planned._

**Preferred model:** separate who owns and operates a network from who regulates and funds it;
support public, concession, public-private and private operation, with revenue recorded against
actual use (§2, §17).

**Where the prototype differs:** utilities ride the road graph instead of networks of their own,
and the external market is one unbounded account instead of priced, finite suppliers with
transport costs.

## Healthcare

**The prototype has** one government-placed building type, the clinic, with a flat capacity of
600 people served, scaled by its electricity and water service. The census reports demand
weighted by age (the very young and the old need more care) against that capacity.

**Next:**

- Demand by age, facility capacity, accessibility, provider operating costs and simple public
  coverage, read by migration and mortality (§11's first implementation). _Planned._
- Provider levels 1–6 with referrals between them (§5). _Planned._
- Composable hospitals assembled from modules (wards, theatres, emergency, imaging,
  laboratories, teaching) under one institution id (§7). _Planned._
- Insurance claims, recoverable advances and workforce training (§3–§4, §9). _Planned._
- Teaching hospitals that produce care and trained staff (§8). _Planned._
- **Accepted** design: care episodes by service and age, capacity from modules and staff,
  levels derived from capabilities, referrals by travel cost, claims with private insurance
  first, recoverable advances as receivables, availability contracts and teaching hospitals —
  [ADR-035](../../../docs/adr/civitas/ADR-035-healthcare-demand-capacity-and-claims.md), on the providers and qualified workforce of
  [ADR-033](../../../docs/adr/civitas/ADR-033-providers-across-buildings-and-qualified-workforce.md).

**Preferred model:**

- Providers are privately owned or operated; the government is the universal public insurer,
  regulator, purchaser and planner, and every licensed provider accepts public insurance.
- Coverage starts at conception, through prenatal care, simulated at cohort level.
- Private insurance is the **primary payer** when both apply; the public plan pays the eligible
  remainder up to its benefit limit, never above the charge.
- The state can settle a patient's remaining balance with the provider as a **recoverable
  advance**, booked as a receivable and repaid in instalments, separate from the ordinary
  benefit.
- Providers range across six levels: independent practice, medical post, medical centre,
  general hospital, regional referral hospital and major medical complex. Capabilities, not the
  level's name, decide which patients a facility treats.
- **Teaching hospitals** carry medical education: fundamentals, simulation, supervised
  rotations, internship, national licensing and residency.

**Where the prototype differs:** the clinic is placed by the government (it needs the
`healthcare` power), its capacity is a flat number, care has no price or payer, and capacity
affects nothing beyond the reported indicator.

## Education

**The prototype has** one government-placed building type, the school, with a flat 300 seats,
scaled by its service. The census counts students (everyone aged 5–14 plus 30% of 15–24)
against seats.

**Next:**

- Aggregate school demand by age, capacity, staffing, accessibility and simple public funding
  (§11's first implementation). _Planned._
- Student cohorts by stage, grade, score band and track, progressing each academic cycle (§9).
  _Planned._
- Campuses composed of classrooms, laboratories and workshops, limited by teachers (§9).
  _Planned._
- National exams, scholarships, specialisation and post-compulsory pathways (§4–§8).
  _Planned._
- **Accepted** design: single-year ages, enrolment by grade, score band and track per
  provider, seats from rooms and teachers, exams and progression as policies, per-student
  funding to providers that open and close on their finances, scholarships, and graduates
  entering a labour market by qualification —
  [ADR-034](../../../docs/adr/civitas/ADR-034-education-cohorts-providers-and-skills.md), on
  [ADR-033](../../../docs/adr/civitas/ADR-033-providers-across-buildings-and-qualified-workforce.md).

**Preferred model:**

- Schools are privately operated; the state pays each school a **per-student public payment**
  for every enrolled, eligible student, once per period.
- **Merit scholarships** raise that payment for high achievers, so they can move to a more
  expensive school without the family paying more.
- The national government funds **strategic secondary tracks** (science, mathematics,
  engineering, computing, technical trades), reviewed every few years; other specialisations
  may be privately funded, while the common curriculum stays universal.
- **National exams** score every student on a 1–100 scale: 70 passes, above 90 may earn a
  scholarship, 95 is excellence.
- **Strict progression**: each required subject is passed on its own; after remediation, a
  failed subject means repeating the year.
- Universities focus on research; professional training happens in institutes, firms and
  teaching hospitals.

**Where the prototype differs:** the school is placed by the government (it needs the
`education` power), its seats are a flat number, there is no payment per student or operator,
and enrolment affects nothing beyond the reported indicator.

## Buildings and urban development

**The prototype has** rectangular multi-tile footprints, four zone types, a data catalog of
building types with housing and job capacities, placement validation, construction times and
developer funding, drawn as coloured footprints with functional labels. This is the first
prototype architecture-and-buildings.md §11 asks for.

**Next:**

- Construction as a lifecycle with permits, workers, materials and phases (national §17).
  _Planned._
- Parcels with frontage and depth, subdivision and assembly, on government-owned land leased
  for a limited number of years, with zoning limiting what a holder builds (§2;
  [ADR-011](../../../docs/adr/civitas/ADR-011-government-owned-land-leased-on-parcels-under-zoning.md)).
  _Planned._
- Building regulations per district: envelopes, heights, setbacks, coverage and floor area,
  read by developers (§2). _Planned._
- Unit mixes, floor area by use and amenities as capacities with costs (§4–§5). _Planned._
- Institutions spanning several buildings under one id (§9). _Planned._
- A pattern book and certification (§10). _Planned._

**Preferred model:**

- Medium and tall buildings compose a **base, body and crown**; houses express it through
  plinth, openings and roofline.
- Narrow plots build to **party walls**, and streets mix heights as parcels redevelop one at a
  time.
- **Courtyard houses** arrange rooms around a usable private garden, with performance that
  depends on its geometry.
- Apartment buildings offer **unit mixes** (around 40, 80 and 120 m² for one to three bedrooms)
  and optional amenities that cost area, money and upkeep.
- A **pattern book** documents recurring solutions with conditions and outcomes, and a
  **certification** reports which rules a building satisfies, partly satisfies or fails.
- Desirability emerges from measured effects (light, privacy, outdoor area) and household
  preferences, never from fixed bonuses.

**Where the prototype differs:** a building is one rectangle with one type's capacities, mixed
use is one fixed type, and zones carry no regulation beyond which types may rise on them.

## Geography, climate and environment

**The prototype has** terrain, elevation in 2 m steps with grading, a river and the estuary, and
forest. Water comes from a regional import and waterside pumps of fixed output; nothing about
weather, soil, hazards or emissions changes the simulation.

**Next** (accepted, not yet built):

- A monthly climate drawn around each scenario's normals, driving solar output, cooling and water
  demand, river flow and recharge; aquifers as lumped stocks that wells draw down, and wells,
  river intakes and estuary intakes as distinct sources —
  [ADR-036](../../../docs/adr/civitas/ADR-036-seasonal-climate-and-water-sources.md).
- A soil layer of catalog classes for foundations, infiltration and crops, and resource deposits
  as finite integer stocks found by survey and worked by extractors —
  [ADR-037](../../../docs/adr/civitas/ADR-037-soil-layer-and-finite-resource-deposits.md).
- Storms, sudestada surges, heat waves and windstorms as seeded monthly events; floods ponding in
  drainage basins or spreading inland from the sea, with damage through asset condition and a
  derived flood-risk map —
  [ADR-038](../../../docs/adr/civitas/ADR-038-floods-and-hazards-as-seeded-events.md).
- Emissions as building and road capabilities, spread as derived air and noise fields, water
  pollution through outfalls into water bodies, and monthly environmental accounts of water,
  land use, depletion and emissions; effects reach health, homes, rents and labour only through
  the models that own them —
  [ADR-039](../../../docs/adr/civitas/ADR-039-emissions-spread-as-derived-fields.md).
- Sewers and drains as gravity networks on the utility kernel, treatment plants, outfalls,
  on-site sanitation that fails on wet ground and leaches into the aquifer, drainage capacity per
  basin, and a building code as policy (national-infrastructure.md §12) —
  [ADR-040](../../../docs/adr/civitas/ADR-040-sanitation-and-stormwater-as-a-utility.md).

**Preferred model:** every place differs by mechanism: low ground is cheap and floods, weak
ground costs foundations, dense unsewered districts sicken, and a noisy or polluted lot rents
for less because households bid less, never through a desirability score.

**Where the prototype differs:** every tile is equally suitable apart from its height and
whether it is water, and water supply never depends on weather or source.

Per-game settings let a player choose weather variability, a climate trend, natural hazards
and their frequency, how resources are discovered and where sewers are required.

## Gaps against the principles

Where the engine departs from [`simulation-principles.md`](./design/simulation-principles.md)
today, checked against the code. Paths are under `app/services/simulation/`.

| Gap                                                                                                                                                                                                                         | Where                                                                                  | Principle                                                                   | Proposed fix                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Migration scales arrivals by an abstract `homeQuality` multiplier and `taxAppeal = max(0, 1 − 2 × incomeTax)`, and departures by `max(0, 0.5 − quality) × 0.1`                                                              | `systems/migration.ts`                                                                 | Simulation design; policy neutrality                                        | Combine a regional comparison of disposable income and service access with a household choice model to decide arrivals and departures: disposable income after rent, tax and bills compared with the region, and access to housing, jobs and services |
| `FOUNDING_LABOR = 10` workers appear in industrial demand with no source                                                                                                                                                    | `systems/development.ts`                                                               | Simulation design                                                           | Draw the first workers from the regional labour market, an external endpoint with finite capacity                                                                                                                                                     |
| Bare numbers in formulas: residential demand's `1.5`, migration's `2`, `0.5` and `0.1`                                                                                                                                      | `systems/development.ts`, `systems/migration.ts`                                       | Policy neutrality (coefficients documented and configurable)                | Name each as a documented constant, and move tunable ones into `WorldConfig`                                                                                                                                                                          |
| Coefficients are module-private constants (`ARRIVAL_RATE`, `HEALTHCARE_WEIGHT`, `DAILY_STARTS`, `CONSUMPTION_SHARE`…), so a scenario or experiment cannot change them                                                       | `systems/*.ts`, `demography.ts`                                                        | Policy neutrality                                                           | Gather simulation coefficients in a configurable parameter set on `WorldConfig`, with today's values as defaults                                                                                                                                      |
| Schools and clinics have flat capacities that only feed `stats.education` and `stats.healthcare`; parks have no capabilities at all                                                                                         | `catalog.ts`, `systems/census.ts`                                                      | Simulation design                                                           | Schools turn students into educated workers over time, clinics treat demand and affect mortality and migration, parks provide recreational space that households weigh                                                                                |
| Nothing explains growth, a development choice, a shortfall or a deficit; `develop` returns `null` without a cause, and the page's growth hint infers reasons from the mirror                                                | `systems/development.ts`, `systems/migration.ts`, `resources/components/game/stall.ts` | Simulation observability                                                    | Systems emit structured diagnostics (demand unmet and why, sites rejected, network full, arrivals and departures by cause) as `WorldChange`s the page reads                                                                                           |
| No history: only `stats` now and the ledger's current and previous month                                                                                                                                                    | `types.ts` (`Stats`, `Ledger`)                                                         | Simulation observability; saves                                             | Keep monthly metric series in the state, bounded and saved                                                                                                                                                                                            |
| Departing residents take no savings while arrivals bring 900 each, so household savings only grow through migration                                                                                                         | `systems/migration.ts`, `systems/demographics.ts`, `commands.ts` (`demolishBuilding`)  | State consistency and accounting                                            | Emigrants take their share of household savings to the external market                                                                                                                                                                                |
| Derived values are saved: `stats` and each building's `network` and `connected` are recomputed by systems but stored in `WorldState`                                                                                        | `types.ts`                                                                             | Save files and versioning                                                   | Mark derived fields and rebuild them on restore, or document why each is authoritative between runs                                                                                                                                                   |
| `findSites` scans every tile of the map for each development attempt, up to eight times a day                                                                                                                               | `systems/development.ts`                                                               | Performance and scalability                                                 | Keep a spatial index of zoned, accessible, free lots, invalidated by zoning, road and building changes                                                                                                                                                |
| Every scenario founds an empty city; `layouts.ts` builds a starter town only through commands, after founding                                                                                                               | `scenario.ts`, `world.ts`, `layouts.ts`                                                | Scenarios and world generation                                              | Let a scenario carry initial population, buildings, networks and budgets, applied at founding (ADR-027)                                                                                                                                               |
| `World.create` throws a `TypeError` for a scenario missing its playable territory, player or funder                                                                                                                         | `world.ts`                                                                             | Observability (reasons a caller can show)                                   | Return a `Result` with a scenario error code (ADR-027)                                                                                                                                                                                                |
| Cohorts have three writers: `demographics`, `migration` and the `demolish` command's eviction                                                                                                                               | `systems/demographics.ts`, `systems/migration.ts`, `commands.ts` (`demolishBuilding`)  | System boundaries and dependencies                                          | One population owner that applies births, deaths, arrivals and departures from requests the others issue (ADR-025)                                                                                                                                    |
| The meter is written by `utilities` and reset by `economy`                                                                                                                                                                  | `systems/utilities.ts`, `systems/economy.ts`                                           | System boundaries and dependencies                                          | Utilities owns consumption by period; the economy reads a closed period instead of clearing shared state (ADR-025)                                                                                                                                    |
| Developers build by calling `checkSite` and `startConstruction` directly, outside the `Command` path the player and governments use                                                                                         | `systems/development.ts`                                                               | System boundaries and dependencies; one command interface for every actor   | Developers issue a construction command with their account as actor, validated and charged like any other (ADR-025)                                                                                                                                   |
| The fixed order with interval alignment cannot express a slower system reacting within its interval, two systems that need each other's output in the same tick, or intervals that leave a system out of step with the tick | `engine.ts` (`step`, `SYSTEMS`)                                                        | System boundaries and dependencies (deterministic multi-frequency strategy) | Keep the order as the strategy, documented in `docs/simulation-rules.md`; add explicit phases (declare, allocate, settle) when a dependency needs a same-tick exchange (ADR-025)                                                                      |
| Land ownership is the zoning layer: there are no parcels, owners, land prices, sales or leases                                                                                                                              | `catalog.ts` (`ZONE`), `types.ts`                                                      | Land ownership and real estate                                              | Parcels on government-owned land, leased for limited terms, with zoning as a rule over them and lease prices from demand and access (ADR-011)                                                                                                         |
| No technology layer: every catalog type is available from the founding, and nothing records a building's technology                                                                                                         | `catalog.ts`                                                                           | Technology and historical progression                                       | Technologies as data, made available by eras; building types require them, and an instance keeps the technology it was built with                                                                                                                     |
| No degradation, maintenance backlog, failure or disruption; dependency propagation stops at water pumps needing power                                                                                                       | `systems/utilities.ts`, `catalog.ts`                                                   | Reliability and system resilience                                           | Asset condition that decays with use and age, maintenance spending that restores it, and failures that propagate through the network graph                                                                                                            |
| No political or institutional rules: elections, approval, legislatures, debt authorisation or intergovernmental agreements                                                                                                  | `scenario.ts`, `commands.ts`                                                           | Political and institutional constraints                                     | Optional, per-mode institutional rules that gate commands; the sandbox keeps unrestricted authority                                                                                                                                                   |
| Geography stops at terrain, elevation, water and forest: no groundwater, rainfall, soil, resources, floods, hazards, pollution or noise; elevation and grading are in progress                                              | `terrain.ts`, `types.ts` (`LayerName`)                                                 | Geography, climate and environment                                          | Climate, aquifers and water sources (ADR-036), soil and deposits (ADR-037), floods and hazards (ADR-038), emissions and their channels (ADR-039), sanitation and drainage (ADR-040), one step at a time                                                                         |
