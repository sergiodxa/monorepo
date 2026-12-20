# ADR-038: Floods and Hazards as Seeded Events

## Status

**Accepted** - 2026-12-20

## Background

The geography principle lists flood-prone areas and natural hazards, and the resilience
principle asks for disruptions that propagate between dependent systems. Buenos Aires floods in
two ways: **pluvial floods**, when a storm drops more rain than the drains carry and water ponds
in the low basins of its buried streams, and **coastal floods** from the _sudestada_, a
south-easterly wind that piles the Río de la Plata against the shore and up the Riachuelo for a
day or two. When both come together, the drains cannot empty into a raised estuary. Today
nothing floods: elevation exists in 2 m steps, but no water ever rises over it.

## Context

- **Floods follow elevation.** [ADR-009](./ADR-009-one-byte-elevation-in-two-metre-steps.md)
  stores heights in 2 m steps, so a flood depth is quantised to 2 m by the ground it covers;
  that is coarse for a 30 cm pluvial flood, which has to be computed as a water level over a
  basin rather than per tile.
- **Damage belongs to the asset model.** [ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md)
  gives every asset a condition, outages with a cause, repair queues and crews. A flood should
  damage an asset through that model, not by writing building state itself.
- **Hazards are rare and the map is small.** A per-tick hydraulic simulation would cost every
  tick for something that happens a few times a year; an event costs only when it happens.
- **Determinism.** A hazard has to come from a random stream and be saved as a scheduled event,
  so a restored save meets the same storm.

## Decision

### Hazards are drawn from a scenario table and scheduled

A scenario lists hazards, each with a kind, a yearly frequency and a magnitude distribution given
as a return-period table:

```ts
interface HazardProfile {
	kind: "storm" | "surge" | "heat-wave" | "windstorm" | "earthquake";
	/** Mean events a year, by month (a twelve-entry table), for a Poisson draw. */
	frequency: number[];
	/** Magnitude for each return period in years, interpolated on a Gumbel scale. */
	magnitudes: { years: number; value: number }[];
	/** Hours the event lasts. */
	duration: number;
}
```

On the first minute of each month a `hazards` system draws, from the `hazards` stream, how many
events of each kind the month holds, when they start and how strong they are, and queues each as
a `ScheduledEvent` of type `hazard`. A storm's magnitude is rainfall in mm over its duration, a
surge's is the water level above mean sea level in metres, a heat wave's is its days above the
threshold. A storm also adds its rain to the month's weather total
([ADR-036](./ADR-036-seasonal-climate-and-water-sources.md)), so storms and monthly
rainfall stay consistent. A scenario may scale frequencies with the climate trend.

A **sandbox command** `trigger-hazard` lets a player or an experiment queue an event of a chosen
kind and magnitude, so defences can be tested on demand.

### Drainage basins are derived from elevation

The map divides into **drainage basins**: every tile flows to its lowest neighbour (north, east,
south, west, in that order on ties) until it reaches water, an outfall or a pit, and a basin is
the set of tiles that share an outlet. Basins, each basin's area, its sealed share and its
lowest tiles are derived on restore and rebuilt only for the basins whose tiles a `grade`
command or a road or building write touched. They are not saved.

### A pluvial flood ponds the excess over each basin

When a storm fires, for each basin:

```text
runoff     = rain × (sealed area × SEALED_RUNOFF + open area × (1 − soil infiltration))
drained    = the basin's drainage capacity (ADR-040) × duration,
             limited by its outlet: an outfall to the estuary drains only while the sea
             level is below it, unless a pumping station lifts the water
excess     = runoff − drained
```

The excess fills the basin from its lowest tiles upward: a priority-flood over the basin's tiles
finds the water level at which the ponded volume equals the excess, and every tile below that
level floods to `level − elevation`. Water above the basin's spill height overflows into the
basin downhill. The flood lasts until drains or infiltration empty it, at the basin's drainage
capacity.

### A coastal flood spreads inland from the sea

When a surge fires, the sea level rises to its magnitude for its duration. A flood-fill from the
sea tiles, and up any river whose surface lies below the surge, floods every tile it reaches
whose elevation is below the surge level. Ground graded higher (an embankment or a levee raised
with `grade`) stops it, so defences are terrain the player builds and maintains. A
`floodGate` building on a river tile closes the river to the surge, and a `pumpingStation`
drains a basin whose outfall the surge blocks, using electricity; without power it stops, so a
storm during a surge and a power cut floods more, as the resilience principle asks.

### What a flood does

A flood writes nothing itself. It produces a **flood record**, `{ event, tiles and depths,
start, end }`, and issues requests to the systems that own each consequence:

- **Damage**: each building and road tile on a flooded tile receives a damage request with its
  depth, which [ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md)'s
  `reliability` system applies: a depth–damage curve per building category (condition lost per
  metre of water) lowers its condition, and a loss past the failure threshold is an outage with
  the cause `flood`, queued for repair by its owner's crews. Capacity then follows ADR-018's
  capacity curve.
- **Downtime**: a flooded building is out of service while water stands on it, so its jobs,
  homes and services drop for the flood's duration through `indicators.ts`' efficiency, and a
  flooded road tile is impassable for routing.
- **Displacement**: residents of a flooded home are counted as displaced in the flood record and
  stay in the city's cohorts; only a home the asset model declares unusable evicts them, booked
  as `evictions` like any lost home.
- **Health**: floodwater mixed with sewage (from combined sewers or flooded cesspits,
  [ADR-040](./ADR-040-sanitation-and-stormwater-as-a-utility.md)) adds exposure that
  the health model reads.
- **Perceived risk**: the record is kept for a bounded history, which households weigh through
  expected annual damage ([ADR-039](./ADR-039-emissions-spread-as-derived-fields.md)).

### Flood-prone areas are a derived risk map

The **flood-risk map** gives, for each tile, the depth of a 10-year and a 100-year pluvial and
coastal flood, computed by running the same ponding and spreading with those magnitudes. It is
derived, recomputed only for basins whose shape or drainage changed, and read by the build
preview, by households' expected annual damage and by developers' appraisal.

### Other hazards

- **Heat waves** add heat exposure: days above the scenario's threshold add urgent episodes in
  the oldest cohorts at a documented rate, which [ADR-035](./ADR-035-healthcare-demand-capacity-and-claims.md)'s
  health model treats or leaves untreated, and raise cooling demand through the weather channel.
- **Windstorms** damage buildings with a fragility curve by category, through ADR-018,
  and can fell trees onto roads (a road tile blocked until cleared).
- **Earthquakes** are in the catalog for other scenarios: shaking by distance from a drawn
  epicentre, damage by a fragility curve per category. Buenos Aires' frequency is zero.
- **Drought** is not an event: it is a run of dry weather draws, which lowers river flow and
  recharge.

### Default Buenos Aires values (illustrative, to calibrate)

| Hazard     | Frequency                                               | 2-year           | 10-year          | 100-year          | Duration |
| ---------- | ------------------------------------------------------- | ---------------- | ---------------- | ----------------- | -------- |
| Storm      | about 6 heavy storms a year, most from October to April | 45 mm in an hour | 70 mm in an hour | 100 mm in an hour | 1–3 h    |
| Surge      | about 2 a year, mostly April to October                 | 1.4 m above mean | 2.3 m            | 3.2 m             | 24–36 h  |
| Heat wave  | about 1.5 a year, December to February                  | 3 days           | 6 days           | 10 days           | —        |
| Windstorm  | about 2 a year                                          | 70 km/h gusts    | 100 km/h         | 130 km/h          | 6 h      |
| Earthquake | none                                                    | —                | —                | —                 | —        |

With the generated coast rising from 0 to 6 m in 2 m steps, a 10-year surge covers the 2 m
strip and a 100-year surge reaches part of the 4 m strip; old drains of a 2-year design flood
the low basins a few times a decade.

### Saves

One save version adds `hazards: { records: FloodRecord[] }`, bounded to the last ten years, the
`hazards` random stream and the scenario's hazard profiles in `config`. Queued hazard events
live in `events` like any other. A migrated save starts with no records and draws its first
hazards on the next month start.

### Performance

Nothing runs per tick. Basins are rebuilt incrementally on elevation, road and building writes.
A storm costs a priority-flood over the tiles of the basins that overflow; a surge costs one
flood-fill bounded by tiles below the surge level. The risk map is rebuilt per changed basin.

### The renderer

- A **flood-risk overlay**: blue tints by depth for the 10- and 100-year flood, a toggle between
  pluvial and coastal, and basin outlines labelled with their drainage design storm.
- A **live flood**: during an event, flooded tiles tinted by depth from the record's change, and a
  banner with the event's kind and magnitude.
- **Flood history** in the inspector: past floods on this tile and their damage.

## Consequences

### Positive

- **Low ground is a trade-off**: cheap, flat and close to the water, and it floods.
- **Interacting causes**: a surge blocks gravity outfalls, a power cut stops pumping stations,
  sealed ground and old drains make pluvial floods worse.
- **Damage has one owner**, the asset model, so repair, insurance and maintenance stay in one
  place.

### Negative

- **Bathtub ponding is crude**: no flow velocity, timing or routing between streets; water
  appears at its final level.
- **2 m steps** make the coastal flood edge coarse: a tile is in or out by its step.
- **Depends on reliability**: damage needs ADR-018's condition model; until it lands a flood can
  only cause downtime.

### Neutral

- **Sandbox triggering** lets the player test defences without waiting for the weather.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Hazard draws.** New `hazards.ts` (profiles, Gumbel interpolation, monthly Poisson draws),
   tests on frequency and magnitude over many years. _New file; can start now._
2. **Basins.** New `basins.ts` (flow directions, basin labels, incremental rebuild after a
   change), tests on a crafted map and that a graded ridge splits a basin. _New file; can start
   now; reads `elevation.ts` only._
3. **Ponding and surge spread.** Pure functions over a basin and the elevation layer, tests on
   volumes, spill to the next basin and a levee stopping a surge. _New files._
4. **Hazard events in state.** `types.ts`, `engine.ts` (`hazard` event), `systems/hazards.ts`,
   the save version, `trigger-hazard`; tests that a restored save meets the same storm.
   _After ADR-036 step 2 (storm rain joins the weather); save version in the agreed order._
5. **Flood consequences.** Downtime through efficiency, displacement as a population flow,
   damage requests. _Downtime collides with civitas-tests' diagnostics and population-flow work;
   damage waits for ADR-018's condition step (civitas-land-tech) and enters it as a request in
   ADR-025's declare phase._
6. **Pumping stations and flood gates**, with electricity dependency. _After ADR-040's
   drainage capacity._
7. **Heat waves and windstorms** through the health and asset models. _After ADR-035's health
   consequences step and ADR-018's condition step._
8. **Renderer**: risk overlay, live flood and history, for civitas-ui.

## Alternatives Considered

### Static flood zones from elevation alone

Tiles below a fixed height are "flood-prone" and pay a surcharge or a desirability penalty.

- **For**: trivial.
- **Against**: an unexplained penalty, no storms, no defences, no interaction with drains or
  power; the principles forbid it.

### A cellular shallow-water model every tick

- **For**: flow, timing and routing along streets.
- **Against**: a per-tick full-grid computation for an event that happens a few times a year,
  and calibration far beyond what 2 m steps support.

### Ponding without basins: one water level for the whole map

- **For**: one fill per storm.
- **Against**: every low point floods at once regardless of where the rain fell or which drains
  serve it, so drainage investment in one basin helps another.

**Recommendation**: seeded events with basin ponding for storms and a flood-fill for surges, and
a derived risk map, as decided above.

## References

- `apps/civitas/docs/design/simulation-principles.md`, "Geography, Climate, and Environment" and
  "Reliability and System Resilience".
- [ADR-003](./ADR-003-seeded-random-stream-per-system.md): random streams.
- [ADR-009](./ADR-009-one-byte-elevation-in-two-metre-steps.md): 2 m steps.
- [ADR-036](./ADR-036-seasonal-climate-and-water-sources.md),
  [ADR-040](./ADR-040-sanitation-and-stormwater-as-a-utility.md).
- [ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md): condition, outages and
  repair, which flood damage enters.
- [ADR-025](./ADR-025-system-ownership-and-tick-phases.md): requests between owners.
- [ADR-035](./ADR-035-healthcare-demand-capacity-and-claims.md): the health model heat and
  floodwater exposure feed.

## Notes

Return levels are approximate magnitudes for the Río de la Plata at Buenos Aires and its storm
rainfall, chosen for plausible behaviour; each is configurable scenario data.

The user accepted the recommendations (2026-12-20): floods are seeded events that pond in drainage
basins or spread inland from the sea, and hazards are on by default in new Buenos Aires games.
Per-game settings, chosen when a game starts:

- **Natural hazards**: on (default) or off; the sandbox `trigger-hazard` works either way.
- **Hazard frequency**: rare, as the scenario's records (default), or frequent, a multiplier on
  every hazard's yearly frequency.
