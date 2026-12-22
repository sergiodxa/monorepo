# ADR-020: Accessibility, Trip Demand and Congested Assignment

## Status

**Accepted** - 2026-12-20

## Background

The principles ask that roads provide accessibility and transport capacity, not population
growth, and that every outcome have a causal explanation. national-infrastructure.md §18 lists
travel time, freight accessibility and road utilisation and congestion among the national
dashboards. Today nothing moves: there is no travel time, no trip and no congestion.
Commuters to regional jobs are a capped count (`regionalJobs`), and access is a yes or no
(touching the highway's component).

Three proposed records already need a travel-cost figure:

- **[ADR-015](./ADR-015-parcels-leases-and-a-land-market.md)** prices a dwelling by the
  commuting cost it saves, measured weekly between districts by road distance.
- **[ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md)** wears roads by their
  utilisation, from assigned trips.
- **Cause-driven migration** (civitas-tests' queue) compares disposable income after rent, tax
  and bills with the region's.

This record supplies all three from one model.

## Context

- **Zones**: ADR-015 divides the map into districts, one per 32-tile chunk (12 on the default
  map, 192 on 512 × 384). Each external connection is one more zone: the highway entry today,
  and later the port, rail termini and ADR-012's aggregate neighbours.
- **People are cohorts**, not agents: residents per building and age bands per territory. Jobs
  are per building. Trips must be aggregate flows between zones.
- **The road graph** of [ADR-019](./ADR-019-roads-as-a-segment-graph.md) gives each segment a
  capacity and free-flow time, with every segment inside one zone.
- **Determinism**: equal inputs must give equal flows, with no dependence on iteration order
  beyond the stable orders the engine uses.
- **Restore**: anything another system reads between two runs of this model must be in the
  save, or a restore mid-week would see different numbers.

## Decision

### One weekly model in four stages

A new `traffic` system runs weekly, after `census` and before `development`. It reads
buildings, cohorts and the graph, and writes only its own state. Each stage is a named, pure
function in `traffic.ts`, so tests and experiments can call them alone.

**1. Generation.** Daily trip ends per zone and purpose, from documented rates (all in
`WorldConfig.mobility`):

| Purpose    | Produced by                                      | Attracted by                                         |
| ---------- | ------------------------------------------------ | ---------------------------------------------------- |
| `commute`  | employed residents × `COMMUTE_TRIPS_PER_DAY`     | filled jobs per building; regional jobs at the entry |
| `school`   | students (from cohorts) × `SCHOOL_TRIPS_PER_DAY` | school seats (or civitas-services' allocation)       |
| `shopping` | households × `SHOPPING_TRIPS_PER_DAY`            | commercial floor area                                |
| `freight`  | ADR-022's goods flows ÷ payload per truck        | ADR-022's goods flows                                |

Residents per zone come from the buildings in it. Employed and student shares come from the
territory's cohorts, so a zone of retirees produces no commuters. When the transport model
lands, the census's commuters to regional jobs come from the commute distribution here,
replacing the cap.

**2. Distribution.** A gravity model per purpose: trips from zone _i_ to _j_ are proportional
to the attractions at _j_ times `exp(−β_purpose × cost_ij)`. Commuting is **doubly
constrained**: it is balanced with a fixed `DISTRIBUTION_ITERATIONS` of Furness iterations, so
the trips into a zone match its filled jobs. School and shopping trips are constrained only at
the home end. The cost is the mode-choice log-sum from the previous week (below), so
congestion and new transit change where people go, not only how.

**3. Mode choice.** A multinomial logit between `walk`, `car` and, once ADR-021 lands, `bus`
and `rail`. Each mode has a generalised cost: time × the purpose's value of time, plus money
(operating cost per km, tolls, fares, parking), plus a documented mode constant. Car
availability is a share of households (a `WorldConfig` field) until ADR-024's fleets replace
it. On a 1 km map, walking takes a real share, as it should.

**4. Assignment.** Car and truck trips are loaded onto the graph for one **peak hour**, the
daily trips times each purpose's `PEAK_HOUR_SHARE`, with trucks weighted by
`TRUCK_PCU`:

- **Method of successive averages** with a fixed `ASSIGNMENT_ITERATIONS` (default 4). Iteration
  _k_ finds each origin's shortest paths by current congested time (Dijkstra, ties broken by
  node id), loads all trips on them, and averages the result into the flow with weight 1/_k_.
- **Delay** follows the BPR curve, `time = freeFlow × (1 + BPR_ALPHA × (flow / capacity)^BPR_BETA)`,
  with α = 0.15 and β = 4 as documented, configurable defaults.
- **Cold start**: every run starts from free-flow times, so a week's result depends only on
  the state at that tick. A fixed iteration count bounds the cost and makes the result exact to
  reproduce, at the price of approximating rather than reaching equilibrium. The gap to
  equilibrium is reported, so a tuning experiment can raise the count.
- **Tolls** add the toll divided by the value of time to a segment's cost, so a toll diverts
  traffic as a price, and the trips that still cross it pay it.

### What is saved and what is derived

- **Saved**: each segment's peak `flow` (on the segment, ADR-019), the weekly accruals by payer
  of tolls and car operating cost (`mobility.accrued`, billed monthly by the economy, the way
  the utility meter is), and a small `mobility.skims` table: generalised cost per purpose from
  each zone to each zone, as integers in centavos. That is 12 × 12 on the default map and
  192 × 192 (about 37,000 numbers) on the largest benchmark map. Other systems read these
  between runs, so they are authoritative until the next run, like `stats`.
- **Derived**: congested times (flow and graph through BPR), shortest-path trees, and
  accessibility indices, recomputed on read from the saved figures.

### Accessibility, and where it may act

Accessibility is a measured figure, never a bonus. It reaches other systems only through
channels that are themselves modelled:

- **Measures**, per zone and per purpose:
  - the **log-sum** of generalised cost to every destination, in money: what a resident would
    pay, all modes considered, to reach jobs, schools or shops;
  - **cumulative opportunities**: jobs within 15, 30 and 45 minutes, by mode, for the page.
- **Land prices** (ADR-015): the land market's weekly "commuting cost per district" reads the
  commute log-sum in place of road distance × cost per km. A dwelling's rent rises with the
  travel cost it saves, and a developer's bid follows the rent. A parcel's walk to the nearest
  stop adjusts its own transit cost, so a station changes prices over walking distance, not
  over a whole district (ADR-021).
- **Development**: only through the appraisal: expected rents, and for firms, the freight cost
  in their operating surplus (ADR-022). No accessibility term enters a demand or a probability
  directly.
- **Migration** (civitas-tests): the household budget the regional comparison uses subtracts
  travel cost (money, plus time at the value of time) beside rent, tax and bills. A city whose
  commutes get slow becomes a costlier place to live, and the comparison says so.
- **Services** (civitas-services): school and clinic catchments read the same skims.

### Commands

None for the model itself. Its policy levers live elsewhere: road designs and tolls (ADR-019),
transit (ADR-021) and parking prices later. `WorldConfig.mobility` holds every rate,
coefficient and value of time, so experiments compare alternatives.

### Diagnostics

The model explains itself from figures it already computes:

- **Why a segment is congested.** For every segment whose volume over capacity exceeds
  `CONGESTION_REPORT_THRESHOLD`, the last iteration records its top
  `SELECT_LINK_PAIRS` origin–destination pairs by flow. The cause names the share of flow by
  purpose and pair, the capacity lost to condition or works, and whether the pairs have an
  alternative within `ALTERNATIVE_ROUTE_MARGIN` of the cost. For example: "Avenida 3 carries
  1,840 pcu/h against 1,600; 62% are commuters from district C3 to the highway entry; no other
  route within 20%; capacity is down 10% from wear."
- **Why commuting is slow from a zone**: its log-sum split into walking, waiting, riding and
  delay.
- **History** (civitas-tests): monthly series of average peak delay, vehicle-kilometres,
  trips by mode and purpose, and tolls collected.

### Renderer

- **Congestion overlay**: segments coloured by volume over capacity in
  `CONGESTION_BANDS` (free, busy, congested, gridlocked), on top of the lane widths of
  ADR-019. The `traffic` change carries only segments whose band changed, so the stream stays
  small.
- **Flow overlay**: band width proportional to peak flow, for reading where traffic goes.
- **Accessibility overlay**: zones tinted by jobs within 30 minutes, with the zone grid drawn.
- **Inspector**: the congestion cause above, for a segment, and a zone's log-sums.

### Performance

- **Weekly, not per tick.** One run is `ASSIGNMENT_ITERATIONS` × zones shortest-path trees over
  the segment graph: on 512 × 384, 4 × 193 Dijkstra runs over a few thousand segments, once a
  week. The benchmark records it as its own workload before the system is registered.
- **Zones, not buildings**, are the origins, so cost grows with the map's chunks, not its
  buildings.
- **Skipped when nothing changed**: when the graph version and every zone's trip ends equal last
  week's, the run reuses last week's result.
- **Large cities**: above 20,000 residents the assignment runs by junction over the week's hours,
  and large cities measure travel times a few districts an hour
  ([ADR-056](./ADR-056-traffic-and-travel-times-for-large-cities.md)).

## Consequences

### Positive

- **Travel cost explains land prices, development and migration** through stated channels,
  with nothing added as a bonus.
- **Congestion with reasons**, which the page reads.
- **One model feeds four records** (land, reliability, migration, services) and the transit and
  freight records.

### Negative

- **Many coefficients**: trip rates, decay parameters, values of time, mode constants and peak
  shares need calibration with headless experiments; defaults are illustrative.
- **Approximate equilibrium**: a fixed number of averaging iterations is not exact user
  equilibrium. Flows can oscillate on networks with many near-equal routes.
- **District resolution**: trips inside one zone never reach the graph, so local streets show
  no congestion. That is acceptable at 320 m zones and tunable by chunk size.

### Neutral

- **One peak hour** stands for the day's congestion; off-peak travel uses free-flow times.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Pure stages.** New `traffic.ts` (generation, gravity with Furness, logit, BPR, MSA) and
   `traffic.test.ts` over hand-built graphs: conservation of trips, symmetry, determinism, and
   a two-route network where MSA converges toward equal times. _No collision; can start now._
2. **Zones.** `zones.ts`: the district of a tile, centroids and connectors from buildings'
   frontage; shared with ADR-015's market. _Coordinate with ADR-015 step 6 so one module
   defines districts._
3. **The traffic system and its state.** `systems/traffic.ts` registered after `census`;
   `types.ts` (`mobility`, `RoadSegment.flow`), migration, `traffic` change. Tests: flows
   reproduce after a restore, and a new parallel road halves a bottleneck's volume over
   capacity. _After ADR-019 step 3, and after civitas-tests' integer money and history._
4. **Congestion overlay and inspector** (civitas-ui).
5. **Accessibility into land.** The market reads commute log-sums. _After ADR-015 step 6._
6. **Travel cost into migration and the census.** Commuters to regional jobs from the
   distribution; migration's budget subtracts travel cost. _Coordinate with civitas-tests'
   cause-driven migration: land it after, through a `travelCost(zone)` helper in
   `indicators.ts`._
7. **Tolls billed.** The economy bills `mobility.accrued` as `tolls` and `vehicle-operating`
   (households and businesses → collector and → external); a long-run money conservation test.
   _After integer money._
8. **Congestion diagnostics** through civitas-tests' diagnostics format.

## Alternatives Considered

### All-or-nothing assignment

Every trip on its free-flow shortest path.

- **For**: one pass, simplest.
- **Against**: no congestion, which is half the point; a new road never relieves anything.

### Frank–Wolfe user equilibrium

Iterate until the relative gap falls below a tolerance.

- **For**: the textbook equilibrium.
- **Against**: iteration count depends on the network, so run time varies week to week, and the
  result depends on floating-point convergence details. Fixed-iteration MSA gives the same
  structure with a bounded cost, and a later switch keeps the saved shape.

### Agent-based trips

Each household's member travels on a schedule.

- **For**: the richest behaviour.
- **Against**: cost grows with population, against the principles' aggregate models; the
  engine has cohorts, not people.

### Accessibility as a score that scales demand

A per-zone index multiplying residential demand.

- **For**: easy to tune.
- **Against**: an unexplained multiplier, which the principles rule out.

**Recommendation**: four-stage aggregate model with fixed-iteration MSA and cold starts, as
decided above.

## References

- `apps/civitas/docs/design/national-infrastructure.md` §4, §8, §18.
- `apps/civitas/docs/design/simulation-principles.md`, "Simulation Design Principles" and
  "Simulation Observability".
- [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md),
  [ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md),
  [ADR-019](./ADR-019-roads-as-a-segment-graph.md).

## Notes

The user leaves engine structure to the recommendations (2026-12-20), so this record adopts
fixed-iteration MSA with cold starts and one peak hour a week. A second peak can come later as
more data in the same assignment. It has no player-facing question.
