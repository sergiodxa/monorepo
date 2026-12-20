# ADR-021: Buses and Commuter Rail as Transit Lines

## Status

**Accepted** - 2026-12-20

## Background

national-infrastructure.md §7–§8 asks for cities planned around a multimodal network: basic
buses first, then suburban and commuter rail, with stations as development nodes whose land
value comes from accessibility, service quality, demand and regulation, never from the station
by itself. §17 asks that fares, subsidies and operating costs be recorded against actual use.

In the Buenos Aires scenario, commuter rail is the power of a joint authority, the
Autoridad Metropolitana de Transporte Ferroviario, shared by the city and the province.
[ADR-013](./ADR-013-joint-authorities-decide-by-majority.md) says it decides by majority, with
the chair breaking a tie.

## Context

- [ADR-019](./ADR-019-roads-as-a-segment-graph.md) gives a road graph with times, and a graph
  kernel that a rail network can reuse.
- [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md) chooses modes by
  generalised cost and measures accessibility per zone. Transit joins it as two more modes.
- [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md) prices land by the travel cost a
  location saves, and lets a government reserve and lease parcels.
- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md): a vehicle keeps its
  technology until it is replaced.
- The map is about 1 km across, so rail's value is mostly the link to the region: riders to and
  from ADR-012's aggregate neighbours through a terminus at the map's edge.

## Decision

### Lines, stops and service

```ts
interface TransitLine {
	/** "tl-<n>". */
	id: string;
	mode: "bus" | "rail";
	name: string;
	/** The government or authority that runs it, and pays and collects through its account. */
	operator: string;
	/** Bus: stops on road segments. Rail: stations on rail nodes. In running order. */
	stops: string[];
	/** Peak vehicles an hour in each direction; off-peak service is `OFF_PEAK_SHARE` of it. */
	frequency: number;
	/** A vehicle type id from the catalog: capacity, speed, energy, technology, cost. */
	vehicle: string;
	fare: { kind: "flat"; amount: number } | { kind: "distance"; base: number; perKm: number };
	/** Riders in the peak hour on each leg between consecutive stops, from the last assignment. */
	load: number[];
}

/** WorldState gains: */
transit: {
	lines: Record<string, TransitLine>;
	stops: Record<string, { id: string; x: number; y: number; segment?: string; station?: string }>;
	/** Vehicles owned, by operator, type and year bought: they keep their technology. */
	fleets: Record<string, { type: string; year: number; count: number }[]>;
	accrued: Record<string, Record<string, number>>;
}
```

- **A bus line runs on roads.** Its path between consecutive stops is the shortest congested
  path on the road graph. It is derived, and recomputed when the graph version changes. A line
  whose path breaks keeps its stops and reports `route-broken` until a path exists again.
- **A rail line runs on track.** Track is a second network on ADR-019's kernel: rail nodes and
  segments, with designs (single or double track, electrified or not, line speed, and capacity
  in trains an hour), structures (bridges, viaducts, tunnels, cuttings) and owners, built with
  `build-rail`. Track crosses a road on one tile only as a **level crossing**, which lowers the
  road segment's capacity by the trains an hour × `LEVEL_CROSSING_CLOSURE_MINUTES`, or
  grade-separated by a structure.
- **Stations and depots are buildings**, catalog types with capabilities: a station's
  `platformLength` and `passengersPerHour`, and a depot's `vehicleBerths` and `jobs`. A rail
  stop names its station; a bus stop is a point on a road segment with no building.
- **Cycle time** is the line's running time end to end and back, plus dwell per stop. Bus
  running time is congested road time, so traffic slows buses. The **fleet a line needs** is
  `ceil(cycle time × frequency)`. When an operator's fleet is short, the service runs at the
  frequency its fleet can sustain, and the line reports `fleet-short` with the gap.
- **Buying vehicles** (`buy-vehicles`) moves money operator → external as `vehicles`. A bought
  vehicle keeps its type and year (ADR-016), so a fleet of old buses stays old until replaced.

### Riders

Transit joins ADR-020's mode choice:

- **Generalised cost** of a zone pair by transit: walk to the stop at walking speed, wait
  `WAIT_SHARE_OF_HEADWAY` × headway, ride time, transfers with `TRANSFER_PENALTY_MINUTES`,
  walk from the stop, and the fare. A transit network (stops and line legs) is a third graph,
  built from the lines and the road times, and shortest paths run over it as over roads.
- **Crowding**: when a leg's load exceeds its capacity (frequency × vehicle capacity), riders
  on it perceive time × `1 + CROWDING_FACTOR × (load / capacity − 1)`. This is applied inside
  the same averaging iterations, so overloaded lines shed riders to other lines, other modes
  or other destinations.
- **Parcel access**: a parcel's walk to its nearest stop replaces its zone's average access
  walk when the land market appraises it. A parcel two minutes from a station has a lower
  transit cost than one twelve minutes away in the same district.

### Money

Every flow is a transfer, booked under a reason a ledger reader understands:

| Flow                     | From → to                     | When                                   |
| ------------------------ | ----------------------------- | -------------------------------------- |
| `fares`                  | households → operator         | monthly, riders × fare, from accruals  |
| `wages`                  | operator → households         | monthly, vehicle-hours × crew × wage   |
| `energy` / `electricity` | operator → external / utility | monthly, by vehicle-km × consumption   |
| `vehicles`               | operator → external           | on purchase                            |
| `transit-subsidy`        | government → operator         | monthly, the policy's share of deficit |
| `authority-contribution` | members → joint authority     | monthly, by the scenario's shares      |

- **Crew are jobs**: vehicle-hours ÷ shift hours are filled from the labour force like any jobs,
  at the depot. A line with no workers runs no service.
- **Operating cost is real**: an empty line still costs crews, energy and maintenance, so a
  transit deficit is visible and explained.
- **Who operates buses is a per-game setting**, `busOperation`: `public` (the default), where
  the city runs its lines and sets frequency and fares itself, or `contracted`, where a private
  operator runs them under a contract that sets fares, minimum frequency and a subsidy
  formula, and the city pays the subsidy. Rail is always run by the joint authority.
- **The fare scheme is chosen per line**: flat (the default for a new line) or distance-based.

### Buses first, then rail through the joint authority

- **Buses** need `transportation`. In `ARGENTINA` the city runs them.
- **Commuter rail** needs `commuter-rail`, which only the metropolitan rail authority holds. A
  command from it is a **proposal** its members vote on (ADR-013). The player, as the city,
  proposes: `build-rail`, a station, `create-transit-line` with mode `rail`, a frequency or a
  fare. The province votes as a simulated government
  ([ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md)), and the chair
  breaks a tie. Members fund the authority by the scenario's contribution shares; a member
  that cannot pay its share leaves the authority short, which shows as a deficit, not a veto.
- **Rail reaches the region** through an external rail connection at the map's edge, where
  ADR-012's aggregate neighbours are a zone whose residents and jobs produce and attract trips.
  That is what makes a commuter line worth running on a 1 km map.

### Transit-oriented development, through the land market only

A station changes nothing by itself. Development follows when, and because:

1. the station lowers the transit cost from nearby parcels to jobs, which ADR-020 measures;
2. ADR-015's market turns lower travel cost into higher rent and higher bids;
3. zoning near the station allows denser types, which is the player's choice;
4. the land owner (the city, or the authority on parcels it reserved) leases at the higher
   premium. Rail-plus-property finance is the authority holding reserved parcels around its
   stations and collecting their premiums and ground rent, through ADR-015's flows.

A station in a place no one wants to go raises no rents, because nothing in this chain moves.

### Commands

`create-transit-line`, `edit-transit-line` (stops, frequency, vehicle, fare),
`remove-transit-line`, `buy-vehicles`, `sell-vehicles`, `build-rail`, `set-transit-subsidy`.
Stations and depots use `place-building`. New `RejectionCode`s: `stop-off-network`,
`route-unreachable`, `no-depot`, `station-too-short` (platform shorter than the vehicle),
`proposal-pending` (an authority command waiting for its vote).

### Save migration

One save version: empty `transit`, no rail network, and the scenario's external rail
connection added for scenarios that define one. No existing behaviour changes.

### Diagnostics

**Why a station is underused.** For each station or stop below
`UNDERUSE_THRESHOLD` of its capacity, the cause decomposes the transit cost for the zone pairs
it serves against the car's, and names the largest term:

- `small-catchment`: few residents or jobs within `STOP_WALK_RADIUS`;
- `long-wait`: headway above the threshold, so waiting dominates;
- `slow-ride`: buses stuck in congestion, or a slower line than the road;
- `fare-above-car`: fare above the car's operating cost and toll for the same pair;
- `destinations-off-line`: the catchment's jobs are elsewhere;
- `no-feeder`: no bus connects to it within walking distance.

Lines also report `fleet-short`, `route-broken`, `overcrowded` (load above capacity, with the
leg) and their monthly deficit by component (fares, wages, energy, vehicles).

### Renderer

- **Transit lines** drawn in their line colour, offset beside the road or on the track, with
  thickness by frequency, station dots sized by boardings, and a dashed line for a planned
  line awaiting an authority vote.
- **Load overlay**: each leg filled in proportion to load over capacity.
- **Inspector**: per line, frequency, fleet, cycle time, riders, deficit; per station, its
  catchment and the underuse cause.
- **Changes**: `transit-line`, `transit-line-removed`, `transit-stop` and a weekly
  `transit-load` with the legs whose band changed.

### Performance

- Paths of bus lines are recomputed only when the graph version changes.
- The transit network has stops and legs, not tiles: shortest paths over it run once per zone
  per averaging iteration, inside ADR-020's weekly run.
- Fleet, cost and fare accruals are per line, monthly.

## Consequences

### Positive

- **Transit has real costs and real riders**, and both explain themselves.
- **TOD emerges** from accessibility, zoning and leasing, with no station bonus.
- **The joint authority plays a part**: rail needs the province's vote and money.

### Negative

- **Another graph and more state**: lines, stops, fleets, and a third shortest-path network.
- **Frequency-based service**: no timetables, no bunching, no capacity per train path beyond a
  segment's trains an hour.
- **Tuning**: waiting, transfer and crowding penalties shape ridership and need experiments.

### Neutral

- **Metro, tram, school buses and intercity rail** are more vehicle types and designs on the
  same model, later.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Transit maths.** New `transit.ts` (cycle time, fleet need, wait, crowding, fare) and
   `transit.test.ts`. _No collision; can start now._
2. **Lines and stops in state.** `types.ts`, `world.ts` migration, `changes.ts`, bus line
   commands and the depot type. Tests for every rejection, paths that break and recover.
   _After ADR-019 step 4 and ADR-020 step 3._
3. **Buses in mode choice.** The transit network in `traffic.ts`; tests that a bus line between
   two congested districts takes riders and frees road capacity.
4. **Bus money.** Fares, wages, energy, vehicles and subsidy in the economy, with a money
   conservation test. **Renderer** for bus lines (civitas-ui). _After integer money._
5. **Rail network.** Track on the graph kernel, `build-rail`, level crossings, stations;
   tests for clearance and crossings. _After ADR-019 step 5 (structures)._
6. **Authority proposals.** Rail commands as proposals voted by members (ADR-013's mechanism);
   contributions. _Coordinate with civitas-gov, which designs institutions and regions._
7. **External rail and TOD.** The rail connection zone from ADR-012's neighbours; parcel walk
   access in the appraisal. _After ADR-015 step 7._

## Alternatives Considered

### Timetabled services with individual trains and buses

- **For**: bunching, delays and exact capacities.
- **Against**: cost grows with vehicles and minutes, and a riders' model at cohort level gains
  little from it at this map scale.

### Transit as a coverage radius

Stops serve everyone within a radius; ridership is a share of the covered population.

- **For**: very simple.
- **Against**: no destinations, no competition with the car, no crowding; a coverage share is
  the unexplained multiplier the principles exclude.

### Stations raise nearby land value directly

- **Against**: the design document forbids it: value must come from accessibility, service and
  regulation.

**Recommendation**: frequency-based lines inside the ADR-020 model, as decided above.

## References

- `apps/civitas/docs/design/national-infrastructure.md` §7, §8, §17.
- [ADR-012](./ADR-012-one-detailed-city-and-aggregate-neighbours.md),
  [ADR-013](./ADR-013-joint-authorities-decide-by-majority.md),
  [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md),
  [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md),
  [ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md),
  [ADR-019](./ADR-019-roads-as-a-segment-graph.md),
  [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md).

## Notes

Settled (2026-12-20) under the user's rule that a gameplay choice in doubt becomes a per-game
setting: bus operation is the `busOperation` setting, public by default, and fares are chosen
per line, flat by default. This record has no open question.
