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
- Each saved version is its own flat type, one level from the current state —
  [ADR-053](../../../docs/adr/civitas/ADR-053-saved-world-versions-are-flat-types.md).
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
- Migration from household budgets: wages less rent, tax, bills and service shortfalls,
  compared with a regional reference income —
  [simulation-rules.md](./simulation-rules.md#migration-weekly).
- Headless benchmarks (`sdxc run bench`) and experiments that compare variants from one cloned
  start (`sdxc run experiment`) — [README](../README.md).
- Money as whole centavos, rounded half to even where charged —
  [ADR-010](../../../docs/adr/civitas/ADR-010-integer-money-in-centavos.md).
- Per-game settings chosen at the start from the Realistic, Relaxed and Sandbox presets, with
  the mode deciding which governments the player controls —
  [world-model.md](./world-model.md#game-settings),
  [ADR-028](../../../docs/adr/civitas/ADR-028-game-modes-switch-institutional-mechanisms-on.md).
- Policies as catalog data, enacted and repealed by command; utility tariffs are the first
  mechanism, applied once the economy reads them —
  [ADR-030](../../../docs/adr/civitas/ADR-030-policies-and-laws-as-data.md).
- An invariant harness every system registers with, checking after each command and tick and
  replaying for determinism and save-restore — [AGENTS.md](../AGENTS.md#testing).
- Archived engines chosen by a results fingerprint, so a save plays on the engine it names —
  [ADR-043](../../../docs/adr/civitas/ADR-043-archived-engines-chosen-by-results-fingerprint.md).
- Systems own their state, run in five tick phases, and reach other state through owners —
  [ADR-025](../../../docs/adr/civitas/ADR-025-system-ownership-and-tick-phases.md).
- Technologies recorded on each new building by era, scaling its figures for good; diesel retires
  in 2045 — [ADR-016](../../../docs/adr/civitas/ADR-016-technologies-as-data-kept-by-each-building.md).
- Utility bills follow the tariff policy in force; governments borrow from the external market
  at a rate priced by their debt service, with arrears instead of created money —
  [ADR-031](../../../docs/adr/civitas/ADR-031-fiscal-federalism-transfers-and-public-debt.md) (step 1).
- Residents with qualifications; schools and clinics staffed by qualified residents, graduates
  each month and deaths from untreated urgent care —
  [ADR-033](../../../docs/adr/civitas/ADR-033-providers-across-buildings-and-qualified-workforce.md) to ADR-035 (first slice).
- A school roll by grade and score band, year-end exams under a grade-progression policy, and
  upper-secondary tracks limited by schools' laboratories, computer labs and workshops —
  [ADR-034](../../../docs/adr/civitas/ADR-034-education-cohorts-providers-and-skills.md).
- Pupils and patients sent only to schools and clinics within 40 and 60 minutes, unserved
  demand reported as unreached or full —
  [ADR-033](../../../docs/adr/civitas/ADR-033-providers-across-buildings-and-qualified-workforce.md).
- Merit and excellence scholarships paid monthly per scholar to the school's provider —
  [ADR-034](../../../docs/adr/civitas/ADR-034-education-cohorts-providers-and-skills.md).
- Monthly care billing split between private plans, the public plan and households, with
  recoverable advances to clinics —
  [ADR-035](../../../docs/adr/civitas/ADR-035-healthcare-demand-capacity-and-claims.md).
- Density tiers per zoned tile that cap floors, with taller types the ground must carry.
- Developers rebuild taller where land runs out and the tier allows it.
- Land value from jobs within reach times nearby effects, which lease premiums follow —
  [ADR-047](../../../docs/adr/civitas/ADR-047-land-value-from-what-is-nearby.md).
- Scenario policies enacted at founding, given to the government holding each power.
- School and clinic providers, contracting them out, and per-student funding of private
  schools —
  [ADR-033](../../../docs/adr/civitas/ADR-033-providers-across-buildings-and-qualified-workforce.md).
- Monthly weather drawn around the scenario's climate normals, driving solar output, cooling
  power and household water; aquifers, wells and river and sea intakes —
  [ADR-036](../../../docs/adr/civitas/ADR-036-seasonal-climate-and-water-sources.md).
- New games on the full Buenos Aires map, with a city that owns two blocks and builds within its
  limits, crossing the province's land by right of way —
  [ADR-055](../../../docs/adr/civitas/ADR-055-city-limits-on-the-full-map.md) (step 1; buying land
  and cessions follow).
- Grid contracts, gas plants and a large solar farm run cheapest first, and large works feed
  every line along their edge —
  [ADR-058](../../../docs/adr/civitas/ADR-058-large-power-supplies-and-how-they-deliver.md).
- Estuary water plants from a 10,000 m³-a-day starter module to a 1,000,000 m³-a-day waterworks
  built in two halves —
  [ADR-059](../../../docs/adr/civitas/ADR-059-bulk-water-sources.md).
- Cesspits, outfalls, sewers and treatment works, with overflowing cesspits and a river whose
  quality moves stretch by stretch weighing on care, land and intakes —
  [ADR-040](../../../docs/adr/civitas/ADR-040-sanitation-and-stormwater-as-a-utility.md) (storm
  drains and nitrate in wells follow).
- Waste collected by the province until the city runs its own depots, dumps, landfills,
  sorting plant and incinerator, and uncollected waste dirtying districts, sickening children and adults,
  costing approval and sending families away —
  [ADR-057](../../../docs/adr/civitas/ADR-057-waste-collection-and-disposal.md).
- City bus lines drawn through junctions, which commuters weigh against the car, walking or
  cycling, with a suggested next line —
  [ADR-062](../../../docs/adr/civitas/ADR-062-city-bus-lines.md); streets numbered by direction
  and position, named by the player for free —
  [ADR-064](../../../docs/adr/civitas/ADR-064-street-numbers-and-names.md); residents judging their commute
  against what a city their size expects is built and waits behind its setting —
  [ADR-063](../../../docs/adr/civitas/ADR-063-residents-judge-their-commute.md).
- Street litter from foot traffic, cleared by sweeping and bins and cut over years by a
  schools-led clean-streets campaign —
  [ADR-065](../../../docs/adr/civitas/ADR-065-street-litter.md).
- A soil layer pricing foundations and weighting aquifer recharge —
  [ADR-037](../../../docs/adr/civitas/ADR-037-soil-layer-and-finite-resource-deposits.md) (steps 1–3); deposits
  found by survey and worked by extractors (step 4).
- Storm flooding of low ground and sea surges that damage and close what stands there, and a
  10-year and 100-year flood-risk map —
  [ADR-038](../../../docs/adr/civitas/ADR-038-floods-and-hazards-as-seeded-events.md) (first
  slice).
- Taxes collected by every levying government, and coparticipación sharing with debt guaranteed
  by shared revenue — [ADR-031](../../../docs/adr/civitas/ADR-031-fiscal-federalism-transfers-and-public-debt.md)
  (steps 2–3); monthly transfer agreements between governments, and works co-funded by other governments (step 5).
- Content as JSON packs merged by requirement and embedded in each save —
  [ADR-026](../../../docs/adr/civitas/ADR-026-data-content-packs-without-code.md) (through step 5); developed
  starts founded from openings, population, balances or a saved state, checked whole —
  [ADR-027](../../../docs/adr/civitas/ADR-027-scenarios-that-start-developed.md) (steps 1–7).
- Renovating a building to today's technologies, and a monthly list of public buildings whose
  renovation repays itself, approved or automatic —
  [ADR-016](../../../docs/adr/civitas/ADR-016-technologies-as-data-kept-by-each-building.md).
- Zoning that plats lots back from the streets, re-platted with `plat` —
  [ADR-015](../../../docs/adr/civitas/ADR-015-parcels-leases-and-a-land-market.md).
- Land leased from the nation per building site, with premiums, ground rent and renewal unless
  the zoning changed — [ADR-015](../../../docs/adr/civitas/ADR-015-parcels-leases-and-a-land-market.md) (first slice).
- Power and water in lines of their own, laid under new streets by default —
  [ADR-023](../../../docs/adr/civitas/ADR-023-utility-networks-of-their-own.md); internet and
  gas as networks of their own, laid by hand until something draws on them —
  [ADR-044](../../../docs/adr/civitas/ADR-044-internet-and-gas-as-catalog-networks.md).
- Roads saved as a graph of segments with stable ids, built by design, owned, tolled and handed
  between governments —
  [ADR-019](../../../docs/adr/civitas/ADR-019-roads-as-a-segment-graph.md); districts with
  travel times congested by a weekly morning peak from home to workplace and to the regional
  highway, read by land premiums (ADR-020); a large city's peak hour assigned by junction a share
  of districts an hour, and its travel times measured from a saved snapshot a few districts an
  hour — [ADR-056](../../../docs/adr/civitas/ADR-056-traffic-and-travel-times-for-large-cities.md).
- Wear on buildings and roads, worn plants delivering less, and seeded plant failures repaired
  at the owner's cost, maintenance budgets, potholes and repaving, road failures, backup power for clinics and a
  monthly reliability report — [ADR-018](../../../docs/adr/civitas/ADR-018-condition-maintenance-and-scheduled-failures.md).
- The province's other cities simulated as aggregates that age, trade, pay taxes and grow —
  [ADR-032](../../../docs/adr/civitas/ADR-032-aggregate-regions-and-flows-across-borders.md) (first slice).
- Public approval of each government from seven outcomes against adaptive expectations —
  [ADR-029](../../../docs/adr/civitas/ADR-029-institutions-as-configurable-mechanisms.md) (step 1).
- A legislature that votes the player's taxes, loans and laws as bills, by governing and
  opposition blocs with approval thresholds —
  [ADR-029](../../../docs/adr/civitas/ADR-029-institutions-as-configurable-mechanisms.md) (step 2).
- Chamber elections by class, with vote shares from approval and seats by D'Hondt —
  [ADR-029](../../../docs/adr/civitas/ADR-029-institutions-as-configurable-mechanisms.md) (step 4).
- Opposition bills on taxes, and demands for an underserved service's building or for full
  maintenance, announced ahead and open to the executive's veto —
  [ADR-049](../../../docs/adr/civitas/ADR-049-opposition-bills.md).
- Neighbourhoods named by the city where people live or work, divided by water and main roads,
  and renamed by the player —
  [ADR-050](../../../docs/adr/civitas/ADR-050-neighbourhoods-named-by-the-city.md).
- An outside market and region that grow with the city at a capped yearly rate, with business
  profits paid out as dividends, off (`fixed`) in every preset for now —
  [ADR-054](../../../docs/adr/civitas/ADR-054-growth-that-feeds-itself.md) (proposed).
- Simulated governments that balance their budgets and relieve utility tariffs by rule —
  [ADR-017](../../../docs/adr/civitas/ADR-017-simulated-governments-grow-from-passive-to-strategic.md) (rule-based
  step).
- Monthly history of the city in the save, trimmed past `historyMonths` —
  [ADR-041](../../../docs/adr/civitas/ADR-041-monthly-history-in-the-world-state.md).
- Diagnostics each system reports about why it acted, kept at runtime only —
  [ADR-042](../../../docs/adr/civitas/ADR-042-runtime-diagnostics-reported-by-each-system.md).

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

## Proposed future features

Planned work, staged in the [roadmap](./roadmap.md); none of it is a requirement until decided.

- The stages of national-infrastructure.md §19, from utility networks to aggregate foreign
  countries.
- The preferred models for healthcare, education and buildings.
- Advisors who speak for the city and replace the Why? panel —
  [ADR-048](../../../docs/adr/civitas/ADR-048-advisors-speak-for-the-city.md).
- A world oil price, fuel costs and the electric share of vehicles —
  [ADR-045](../../../docs/adr/civitas/ADR-045-world-oil-price-fuel-costs-and-the-electric-share.md)
  (proposed; the price and fuel modules are built, not yet in play).
- Diagnostics, metric history and pre-developed scenarios —
  [gaps](./roadmap.md#gaps-against-the-principles).
- **Proposed**: content as JSON packs with stable ids, versioned schemas, deterministic load
  order and explicit overrides, recorded in each save, and no code from a pack —
  [ADR-026](../../../docs/adr/civitas/ADR-026-data-content-packs-without-code.md).
- **Proposed**: scenarios that start developed, from scripted, generated or stored openings
  applied in a founding mode paid by booked founding capital —
  [ADR-027](../../../docs/adr/civitas/ADR-027-scenarios-that-start-developed.md).
- **Proposed**, for stage 6: vehicle fleets, electrification and progressive inspection —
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
- **Game modes**: a mode switches institutional mechanisms on; sandbox switches none and keeps
  unrestricted authority —
  [ADR-028](../../../docs/adr/civitas/ADR-028-game-modes-switch-institutional-mechanisms-on.md).
- **Institutions**: the player's government never stands for election; elections renew the
  chambers it answers to and, once strategic, simulated executives. Approval is measured per age
  band against adapting expectations, and opposition blocs support a bill when approval is
  above their threshold, with the chair breaking ties —
  [ADR-029](../../../docs/adr/civitas/ADR-029-institutions-as-configurable-mechanisms.md).
- **Fiscal federalism**: new Buenos Aires games use Argentina's split. The nation levies income
  tax and returns a coparticipación share, and the city levies business tax —
  [ADR-031](../../../docs/adr/civitas/ADR-031-fiscal-federalism-transfers-and-public-debt.md).
- **The province's units**: the conurbano's north, west and south corridors plus the main
  provincial cities, governed by the province directly. Simulated governments act on the
  player's map with the powers they hold there, on reserved sites or by a documented site rule,
  with a notice to the player —
  [ADR-032](../../../docs/adr/civitas/ADR-032-aggregate-regions-and-flows-across-borders.md).
- **Policies and laws** are catalog data with stable ids over mechanism keys, changing only
  parameters a system reads, so opposing policies compare on one seed —
  [ADR-030](../../../docs/adr/civitas/ADR-030-policies-and-laws-as-data.md).
- **Land market**: parcels are rectangles; rents follow the market; land is leased by tender
  against a reserve by default. Lease lengths, renewal, resale, ground rent and pricing are
  per-game settings —
  [ADR-015](../../../docs/adr/civitas/ADR-015-parcels-leases-and-a-land-market.md).
- **Technologies** enable or improve building types and stay recorded on each building until it
  is renovated or replaced; the start year and whether eras retire old technology are per-game
  settings, 2025 and yes by default —
  [ADR-016](../../../docs/adr/civitas/ADR-016-technologies-as-data-kept-by-each-building.md).
- **Reliability**: wear lowers capacity and raises the chance of failure; contracted repair
  crews are always available and depots optional; maintenance starts fully funded; critical
  buildings carry backup power. How often failures happen, wear and instant repair are
  per-game settings —
  [ADR-018](../../../docs/adr/civitas/ADR-018-condition-maintenance-and-scheduled-failures.md).
- **National play**: the player can act as the national government outside sandbox mode,
  under the institutional rules of that mode.
- **The external market** is a placeholder until a better simulation of foreign countries
  replaces it.
- **Migration** compares a household's budget, income less costs and service shortfalls, with a
  regional reference income, and households choose by a logistic share; a fuller household
  choice model can extend it.
- **Engine structure** follows the recommendations of the records that propose it; the user
  decides product and player experience only. Systems own their state and run in phases, and
  the tick divides an hour
  ([ADR-025](../../../docs/adr/civitas/ADR-025-system-ownership-and-tick-phases.md)). Saves
  record their content packs, and a pack overrides only the packs it requires
  ([ADR-026](../../../docs/adr/civitas/ADR-026-data-content-packs-without-code.md)). Developed
  starts come from openings in a founding mode or stored states, paid by booked founding
  capital ([ADR-027](../../../docs/adr/civitas/ADR-027-scenarios-that-start-developed.md)).
- **Saves keep their rules**: a save plays by the rules and content it started with for good,
  and game updates and changed content packs reach new games only —
  [ADR-026](../../../docs/adr/civitas/ADR-026-data-content-packs-without-code.md).
- **New-game settings**: a new game offers the presets "Realistic", "Relaxed" and "Sandbox",
  each a full set of per-game settings, with an advanced panel to change any single one —
  [ADR-015](../../../docs/adr/civitas/ADR-015-parcels-leases-and-a-land-market.md),
  [ADR-016](../../../docs/adr/civitas/ADR-016-technologies-as-data-kept-by-each-building.md),
  [ADR-018](../../../docs/adr/civitas/ADR-018-condition-maintenance-and-scheduled-failures.md).
- **Land runs on its own**: zoning cuts lots, they go to tender and developers bid; the player
  sets policy and can act on any single lot from its info panel —
  [ADR-015](../../../docs/adr/civitas/ADR-015-parcels-leases-and-a-land-market.md).
- **Breakdowns** show as map markers and in a monthly reliability report, and notify only when a
  failure cuts power or water to people, one notification per cause —
  [ADR-018](../../../docs/adr/civitas/ADR-018-condition-maintenance-and-scheduled-failures.md).
- **Upgrading public buildings**: the game lists the ones worth upgrading for the player to
  approve, with an automatic policy as an option —
  [ADR-016](../../../docs/adr/civitas/ADR-016-technologies-as-data-kept-by-each-building.md).
- **Starts**: a new game starts on the empty map for now; developed starts serve experiments and
  benchmarks, and when they reach players they come with the scenario's full budget and the
  city already standing —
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
- **Geography, climate and environment** follow the recommendations: weather drawn monthly
  around the scenario's normals, lumped aquifers, a soil layer with farms only in aggregate
  regions, deposits found by survey, floods as seeded events, pollution and noise reaching
  health and homes through their owners' models, and sewers and drains as gravity networks.
  Doubtful gameplay rules are per-game settings: weather variability (normal or steady),
  climate trend (none or warming), natural hazards (on or off) and their frequency, resource
  discovery (survey or revealed) and the sewer requirement (above 150 residents a hectare,
  everywhere or nowhere) —
  [ADR-036](../../../docs/adr/civitas/ADR-036-seasonal-climate-and-water-sources.md) to
  [ADR-040](../../../docs/adr/civitas/ADR-040-sanitation-and-stormwater-as-a-utility.md).
- **Transport** follows the recommendations: roads as a saved segment graph with condition
  per segment, and bridges, ramps and tunnels as decks off the ground —
  [ADR-019](../../../docs/adr/civitas/ADR-019-roads-as-a-segment-graph.md); a weekly traffic model with one peak
  hour and a fixed number of averaging iterations, with accessibility reaching land, firms and
  migration only through travel cost —
  [ADR-020](../../../docs/adr/civitas/ADR-020-accessibility-trip-demand-and-congested-assignment.md); bus and
  commuter rail lines, rail through the joint authority —
  [ADR-021](../../../docs/adr/civitas/ADR-021-buses-and-commuter-rail-as-transit-lines.md); and an export price
  that falls as the city sells more —
  [ADR-022](../../../docs/adr/civitas/ADR-022-freight-endpoints-and-the-port-gateway.md). Doubtful gameplay rules
  are per-game settings: who operates buses (the city, by default, or a contracted operator),
  who rides them (everyone, by default, or only drivers) and whether residents judge their
  commute (ignored for now).
  Each line chooses a flat or distance fare, flat by default.
- **Utilities**: electricity and water run on networks of their own, and every new street lays
  power lines and water mains along it automatically; a city policy switches that off so the
  player lays lines and pipes by hand —
  [ADR-023](../../../docs/adr/civitas/ADR-023-utility-networks-of-their-own.md).
- **Networks** are one generic concept, production plus distribution. Internet and gas follow
  electricity and water as networks, scheduled after ADR-023 and before transit.
- **Interface**: the page's HUD takes its layout from classic city builders (a full-window map,
  a category rail, a status bar, a minimap and a news line) with an original, modern look that
  feels like a video game.
- **View**: the map stays top-down; an isometric view is the project's last step.
- **Potholes**: worn roads stay open but drive slower and damage cars before they fail.
- **Oil and fuel**: a world oil price moves the cost of everything that burns fuel; the
  non-electric share of vehicles sets how much it hurts, and fuel tax and subsidy are policies.
  Local oil wells and refining come later, on
  [ADR-037](../../../docs/adr/civitas/ADR-037-soil-layer-and-finite-resource-deposits.md)'s
  deposits.

## Open design questions

Product and UX questions waiting for the user's answer. None are open.

Elevation's 510 m ceiling is settled as an implementation choice: a scenario that needs more
relief raises its `elevationStep`, keeping the one-byte layer and its save format.
