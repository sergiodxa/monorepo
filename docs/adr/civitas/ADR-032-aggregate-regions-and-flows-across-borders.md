# ADR-032: Aggregate Regions and Flows Across Borders

## Status

**Accepted** - 2026-12-20

## Background

[ADR-012](./ADR-012-one-detailed-city-and-aggregate-neighbours.md) decides that only the
player's city is simulated tile by tile, and every other city is an aggregate unit with
cohorts, accounts, capacities and links. [ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md)
decides that the governments the player does not run start passive, become rule-based once
regional budgets and works exist, and become strategic once elections and legislatures exist.
Each aggregate city grows by its own conditions. Neither record says what an aggregate unit
simulates, how the detailed city exchanges people, money, goods and utilities with it, or how a
rule-based government acts.

Today the rest of the world is a set of endpoints in `WorldConfig.connections`: 120 regional
jobs, 600 kW and 200 m³ a day of imports, and an export market. The Buenos Aires scenario has a
nation, a province and the city, and no partidos.

## Context

- **Jurisdiction never blocks a physical flow** (national-infrastructure.md §18). A commuter
  crosses the General Paz, and power flows over it whoever governs each side. Jurisdiction
  decides who may build a link and who pays.
- **One set of rules**: an aggregate city's economy must follow the same formulas as the
  detailed city's, or a policy would act differently across the border for no modelled
  reason.
- **Money and residents are conserved** across every border, so every cross-border flow is a
  transfer or a cohort move between named accounts and territories.
- **Systems run at fixed intervals in a fixed order.** The detailed city runs hourly and daily,
  and regional flows can settle monthly.

## Decision

### What an aggregate city is

An aggregate city is a territory with cohorts and an `AggregateCity` record, and no tiles:

```ts
interface AggregateCity {
	territory: string;
	/** Its households' and businesses' accounts, like the detailed city's. */
	accounts: { households: string; businesses: string };
	/** Capacities in the units the catalog uses. */
	capacity: {
		dwellings: number;
		dwellingArea: number;
		jobs: Record<Sector, number>;
		electricity: number;
		water: number;
		schoolSeats: number;
		clinicCapacity: number;
	};
	/** Hectares of land still available for development within its limits. */
	developableLand: number;
	/** Map marker, in the province- or country-level map's coordinates. */
	position: { x: number; y: number };
}
```

The playable city is the one exception: its capacities come from its buildings.

### The `region` system

A new system, monthly, before `economy`, owns `aggregates` and the cohorts of aggregate
territories. For each aggregate city in insertion order:

1. **Employment and economy** use the same per-flow formulas as `economy`, moved into a shared
   helper (`economics.ts`) that both systems call, so wages, rent, taxes, consumption and
   upkeep are one rule for both.
2. **Private development** grows dwellings and jobs toward unmet demand. Each step is limited by
   developable land, utility headroom and what its businesses' account can invest at the
   catalog's construction cost per unit. The cost is paid as transfers, and a step that cannot
   be paid does not happen. Growth therefore differs by condition, as ADR-017 asks.
3. **Public capacity** (utilities, schools, clinics) changes only through government commands:
   the province's funding rules while passive, then its rules (below).
4. **Demographics** run on its cohorts with the same `demography.ts` functions.

### Links

`Link = { id, from, to, kind, capacity, travelMinutes, owner }`, where `from` and `to` are
territories and `kind` is `road`, `rail`, `power` or `water`. Links are edges of a regional
graph; civitas-transport's mobility records decide road and rail links' finer model, and this
record needs only capacity and travel time. The detailed city's `ExternalConnection`s each name
the link they join. Building or upgrading a link needs the power for its kind over the
territories it touches. The link's flows never check jurisdiction.

### Flows across borders

All settle monthly in `region`, except utility flows, which the hourly `utilities` system reads
as boundary capacity:

- **Commuters**: residents without a local job are matched to vacancies elsewhere by a gravity
  rule. Each pair's weight is vacancies × `exp(−COMMUTE_DECAY × travelMinutes)`, capped by the
  link's peak capacity. Wages move from the workplace's businesses to the residence's
  households, and each tax is collected by whoever levies that kind over the base's territory
  ([ADR-031](./ADR-031-fiscal-federalism-transfers-and-public-debt.md)). The detailed city's
  `regionalJobs` becomes the vacancies its links reach.
- **Trade**: a share of each city's household consumption is spent in other cities by the same
  gravity on their commercial jobs. It moves from the spender's households to the seller's
  businesses. Industrial output sells to other cities' businesses and the external market.
- **Migration**: cause-driven migration, which civitas-tests is building, compares disposable
  income after rent, tax and bills and access to services across the region's cities, weighted
  by distance, and moves cohorts between territories with their share of savings. The external
  market stays the source and sink for the rest of the world.
- **Utilities**: a city's surplus electricity and water serve deficits elsewhere through
  `power` and `water` links up to capacity. A city pays the supplier at the service contract's
  tariff (ADR-031) or the scenario's wholesale price. Jurisdiction appears only in who owns the
  link and who is billed.

The detailed city's systems read the previous month's regional values (vacancies reachable,
link capacity, import prices), so the hourly and daily systems never wait on the monthly one.

### Who governs an aggregate city

A territory's government is its own, when the scenario gives it one. Otherwise its nearest
ancestor holding each power governs it. With no partidos, the Provincia de Buenos Aires governs
its aggregate cities directly. They are the conurbano's corridors (north, west and south) and
the main provincial cities.

### Simulated governments' behaviour

A new `governance` system, monthly, last, runs every government the player does not control, in
insertion order, by its `behaviour`:

- **Passive** (first stage, ADR-017): `fundingRules`, data such as "spend a share of revenue on
  each power's services in proportion to population" or "keep each service's capacity per
  resident". Each issues the command that buys or releases capacity. Tax rates stay fixed.
- **Rule-based** (second stage): `rules`, catalog entries with stable ids, each
  `{ id, power, when: { indicator, comparison, threshold, forMonths }, then: commandTemplate,
  cooldownMonths }`. Examples: `deficit-raises-tax`, `saturated-link-widened` and
  `power-shortfall-adds-plant`. A rule fires at most once per cooldown.

Every action is a `Command` through `planCommand`, with the same powers, jurisdiction, funds and
institutions as the player. Aggregate units take `add-capacity { actor, territory, capability,
amount }`, priced from the catalog per unit. Each firing, refusal or skipped rule records a
diagnostic `{ government, rule, measured, threshold, command, result }` that the page shows.

A simulated government acts on the player's map with the powers it holds there, such as the
nation's ports and policing. Its works take a site the city has reserved for that use, or the
first valid site by a documented site rule, and each one reaches the page as a notice naming the
rule that placed it.

Strategic behaviour (third stage) waits for elections and legislatures
([ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md)) and gets its own record.

### Commands

`add-capacity`, `build-link`, `upgrade-link`, `set-behaviour` (sandbox and scenario setup), and
the agreement commands of ADR-031 for service contracts across borders. New rejection codes:
`not-aggregate`, `no-developable-land`, `link-endpoints-unjoined`.

### Save migration

The version that introduces aggregates adds `aggregates: {}`, `links: []` and each government's
`behaviour: { stage: "passive", fundingRules: [] }`. A migrated save keeps
`WorldConfig.connections` as its outside world. The endpoints stay active whenever no link
joins the city, so old saves play exactly as before. New Argentina games found the province's
aggregate cities and their links, and drop the endpoints those links replace.

### Performance

`region` costs cities × cohort bands monthly. Gravity flows are pairwise, about 2,500 pairs for
fifty cities, settled once a month. Past a scenario limit (`MAX_PARTNERS`, the nearest
partners by travel time), each city pairs only with those. `governance` evaluates rules ×
governments monthly. None of it touches tiles, so the map's size and the country's size scale
independently, as ADR-012 intends.

## Consequences

### Positive

- **The metropolis exists**: commuters, shoppers, migrants and power cross the border with
  money and residents conserved.
- **Same rules on both sides**: a policy acts the same in the detailed city and its neighbours.
- **Simulated governments are explained**: every action names its rule and measurement.

### Negative

- **Aggregate cities are coarse**: no districts, so a neighbour's internal congestion or service
  geography is invisible.
- **Monthly settlement** delays the detailed city's response to a neighbour's change by up to a
  month.
- **Economy formulas move** into a shared helper, touching `economy.ts`.

## Implementation Plan

Spec first. The global order is in
[ADR-028](./ADR-028-game-modes-switch-institutional-mechanisms-on.md). Steps of this record:

1. **Shared economics helper**: move per-flow formulas from `systems/economy.ts` into
   `economics.ts`, with the ledger unchanged; tests compare books before and after. _Collides with
   cause-driven migration, which reads the same household income; after it._
2. **Aggregate cities in state** and `systems/region.ts` with development, economy and
   demographics, but no flows yet. Tests: a lone aggregate city conserves money and population
   over 30 years, and growth stops at its land limit.
3. **Links and commuters**, replacing `regionalJobs` when linked. Tests: wages cross the border
   conserved, and capacity caps commuters. _Coordinate with civitas-transport's link model._
4. **Trade and utility flows** across links.
5. **Regional migration**, extending cause-driven migration from one comparison region to
   pairwise flows. _After civitas-tests' cause-driven migration._
6. **Passive funding rules** as data, then **rule-based governments** with their catalog,
   `governance` system and diagnostics. _After diagnostics, which civitas-tests is building._
7. **Argentina's aggregate units** in `scenario.ts`, once the user answers the notes.
8. **Province and country maps** with markers, for civitas-ui. Positions come from civitas-geo's
   geography.

## Alternatives Considered

### Neighbours as finer endpoints

Split `connections` into one endpoint per neighbour, with no internal simulation.

- **For**: cheap.
- **Against**: neighbours would not grow, migrate or govern. It contradicts ADR-017's
  emergent, uneven growth.

### Separate simplified rules for aggregate cities

- **For**: faster to tune.
- **Against**: a policy would act differently across a border for no modelled reason, against
  policy neutrality.

### Daily regional flows

- **For**: quicker response.
- **Against**: thirty times the regional cost for flows that change slowly. Monthly settlement
  matches the economy's period.

**Recommendation**: aggregate cities on the shared economics, gravity flows over capacity links
settled monthly, and governments acting through commands with explained rules, as decided above.

## References

- [ADR-012](./ADR-012-one-detailed-city-and-aggregate-neighbours.md),
  [ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md),
  [ADR-028](./ADR-028-game-modes-switch-institutional-mechanisms-on.md),
  [ADR-031](./ADR-031-fiscal-federalism-transfers-and-public-debt.md).
- `apps/civitas/docs/design/national-infrastructure.md` §2, §3, §16, §18.

## Notes

The user answered on 2026-12-20:

1. **The province's units**: the conurbano's north, west and south corridors plus the main
   provincial cities, all governed by the province directly.
2. **Simulated governments on the player's map**: they act there with the powers they hold,
   such as the nation's ports and policing. They place works on sites the city has reserved, or
   by a documented site rule, and the player receives a notice.

The first slice was built on 2026-12-22 (implementation plan steps 2 and 7, with public spending
from step 6), so the province has an economy before links and flows exist:

- **State.** `aggregates` holds each city's cohorts (in the record itself), dwellings, jobs,
  developable hectares and map position. Jobs are one count for now, not split by sector.
- **The `region` system** runs monthly in the settle phase, before `public-finance` and
  `economy`. For each city in territory order, it:
  - draws births, deaths and ageing with the same `monthOfLife` the playable city uses;
  - settles wages, exports, rent, income tax, consumption, imports and business tax;
  - has the governing government (the innermost one with the public-spending power) pay
    `SERVICE_COST_PER_RESIDENT` (40) a month per resident;
  - grows dwellings, then jobs, toward need, capped at 0.5% a month and by land and the
    businesses' funds.

  A month lets anyone no dwelling houses go.

- **Taxes collected outside the playable city** are booked as `regional-income-tax` and
  `regional-business-tax`, so revenue sharing still pools only what was collected in the city.
- **The province is founded with a year of its cities' service costs** in reserve, from the
  external market. Its 4% business tax covers about 60% of those services, so its budget rule
  raises the rate to about 5% in the first months and then holds it near balance.
- **Argentina's units** are the conurbano's north, west and south corridors plus La Plata,
  Mar del Plata and Bahía Blanca, with rounded 2022 census populations.

Links, commuters, trade, utility flows, regional migration, `add-capacity` and the province map
are the next steps.
