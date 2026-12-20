# ADR-019: Roads as a Segment Graph, with Bridges, Ramps and Tunnels

## Status

**Proposed** - 2026-12-20

## Background

national-infrastructure.md §4 asks that a road be more than a rendered line, with route
geometry, travel time, capacity, lanes, surface condition, construction and maintenance cost,
access restrictions, tolls and connections. It also asks for staged widening, private
concessions with tolls recorded against actual users, and later bridges, tunnels, bypasses and
interchanges. §18 asks for domain network graphs with capacity, usage and disruptions.

Today a road is a byte in the `transport` tile layer (`street` or `highway`). `RoadNetwork`
labels the 4-connected components from scratch whenever any road tile changes, and a building
has access when its footprint touches the component the regional highway enters through.
Elevation work ([ADR-009](./ADR-009-one-byte-elevation-in-two-metre-steps.md)) limits a road to
one 2 m step between consecutive tiles, so a cliff, a river or a steep hill stops it.

Every later transport record builds on this one: travel times and congestion
([ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md)), bus routes
([ADR-021](./ADR-021-buses-and-commuter-rail-as-transit-lines.md)), freight
([ADR-022](./ADR-022-freight-endpoints-and-the-port-gateway.md)) and utility lines
([ADR-023](./ADR-023-utility-networks-of-their-own.md)).

## Context

- **Attributes belong to a run of road, not to a tile.** Lanes, design speed, owner, a toll or a
  concession describe a stretch between junctions. A tile layer holds one byte per tile, so it
  can carry a class code but not an owner, a toll or a ledger.
- **Grade separation needs two roads on one tile.** An overpass, an interchange ramp or a
  tunnel under a street puts a second road above or below a surface tile. A one-byte surface
  layer cannot hold that.
- **The graph is rebuilt in full** on any change, scanning every tile. That is cheap on a
  128 × 96 map and grows with the map, against the principle of incremental graph updates.
- **The map is small.** At 10 m tiles the default map is 1.28 × 0.96 km, so most trips inside
  it are short. Travel time is dominated by the links to the region: the highway entry and,
  later, rail. Capacity matters most at the city's entries and on its arterials.
- **[ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md)** (reliability,
  proposed) stores road condition in a per-tile `roadCondition` layer and rebuilds the graph
  from in-service tiles.
- **[ADR-015](./ADR-015-parcels-leases-and-a-land-market.md)** (proposed) keeps roads outside
  parcels as public right of way and measures commuting cost between districts, one district
  per 32-tile layer chunk.

## Decision

### The saved shape: nodes and segments

The road network is saved as a graph, and the surface tile layer is derived from it.

```ts
interface RoadNode {
	/** "rn-<n>", from world.nextId. */
	id: string;
	x: number;
	y: number;
	/** Deck height in metres: the ground level for an at-grade node, the deck for a structure. */
	elevation: number;
}

interface RoadSegment {
	/** "rs-<n>". Kept through edits: a split keeps the id on the part nearer `from`. */
	id: string;
	from: string;
	to: string;
	/** Turning tiles between the two nodes; the path is orthogonal runs between them. */
	via: Point[];
	/** A road design id from the catalog: lanes, speed, capacity, cost, upkeep, technology. */
	design: string;
	structure: "at-grade" | "embankment" | "viaduct" | "bridge" | "cutting" | "tunnel";
	/** The government or account that owns it and pays its maintenance. */
	owner: string;
	/** Set on a tolled segment: what each vehicle class pays and the account that collects it. */
	toll?: { perVehicle: Record<VehicleClass, number>; collector: string };
	/** Peak-hour flow from the last assignment, in passenger-car units an hour (ADR-020). */
	flow: number;
}

/** WorldState gains: */
roads: {
	nodes: Record<string, RoadNode>;
	segments: Record<string, RoadSegment>;
}
```

- **A node sits** wherever the network branches or ends, where the design, structure or owner
  changes, at an external connection tile, and **at every chunk border** a segment crosses. So
  no segment is longer than one chunk's run. Every segment then belongs to one district (the
  zones of ADR-020 and the districts of ADR-015), and an edit touches a bounded number of
  segments.
- **Road designs are catalog data** with stable ids, beside `BUILDING_TYPES`:
  `street-2` (one lane each way), `avenue-4`, `arterial-6`, `motorway-6`, `motorway-8`, each
  with lanes per direction, design speed (km/h), capacity per lane (passenger-car units an
  hour), maximum grade, cost per metre by structure, required maintenance, and the
  technology it requires ([ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md)).
  Today's `street` becomes `street-2`, and the highway becomes `motorway-6` (scenario data).
  One-way streets and bus lanes are later fields of the segment.
- **Length** is the tile count along the path times `tileSizeMeters`, plus the deck's rise on
  a structure. **Free-flow time** is length over design speed, scaled by condition (below).
  Neither is saved.
- **The `transport` layer stays, derived and unsaved.** It holds each surface tile's road class
  for occupancy, site checks, parcels and the renderer. It is rebuilt from the segments on
  restore and kept in step by the `World` methods that add, split and remove segments.
  Viaducts, bridges and tunnels leave the surface tile free, so they are kept in a sparse
  tile → segments index instead.

### Bridges, ramps and tunnels

A segment's deck can leave the ground, which lifts the 2 m step limit wherever the player pays
for a structure:

- **At grade**, a road follows the ground, and today's rule stays: at most `roadMaxClimb` metres
  between consecutive tiles, after grading.
- **Off grade**, the deck rises in a straight line between its two nodes' elevations. The plan
  checks the design's maximum grade (deck rise over length), and then classifies each tile
  against the ground:
  - deck above the ground by up to `EMBANKMENT_MAX_HEIGHT`: **embankment**. It occupies the
    surface tile, like a road.
  - deck higher than that: **viaduct**, or **bridge** over water. The surface tile stays free for
    another road or open land, never a building. Crossing a road or navigable water needs
    `ROAD_CLEARANCE` or `NAVIGATION_CLEARANCE` metres of clearance.
  - deck below the ground: **cutting**, then **tunnel** once the cover reaches
    `TUNNEL_MIN_COVER`. A tunnel may pass under buildings and parcels, and its portals sit on
    surface tiles.
- **A ramp** is an off-grade segment from an at-grade node to a node on a structure.
  Interchanges are built from ramps, with no special case.
- **Cost** per metre comes from the design's price for that structure, and rises with deck
  height or depth. Earthworks for an embankment or cutting use `prices.earthworks`. Every
  figure is a named constant or a `PriceList` field.
- **Junctions only join decks at the same height.** Two segments crossing at different
  elevations on one tile do not meet, so a viaduct over a street is grade-separated with no
  extra rule.

### Ownership, maintenance and tolls

- **The builder owns a segment.** The scenario sets who owns the starting highway. In
  `ARGENTINA` it is the national government, which holds `infrastructure`. `transfer-road`
  moves ownership between governments when both act, and an authority votes under
  [ADR-013](./ADR-013-joint-authorities-decide-by-majority.md).
- **Condition is per segment**, as `{ value, at, rate }`, read the way ADR-018 reads buildings,
  with one failure check per segment. Because segments are cut at chunk borders, events grow
  with segments rather than with tiles. When this record is accepted, ADR-018 drops its
  `roadCondition` tile layer: its Condition and Performance sections, its road-closure step and
  its wear-from-use step move to segments, with wear driven by ADR-020's volume over capacity.
  Condition lowers free-flow speed and capacity through ADR-018's capacity curve, and a closed
  segment leaves the graph, so network splits and alternative routes behave as ADR-018 describes.
  If segments are rejected, ADR-018's tile layer stands as written.
- **Required maintenance** comes from the design, per metre and structure, paid by the owner
  through ADR-018's maintenance system.
- **A toll** is charged per vehicle that crosses the segment. ADR-020's assignment counts those
  vehicles. The traffic system accrues the revenue by payer, and the economy transfers it
  monthly, from households and businesses to the collector, as `tolls`. A toll enters the
  route choice as generalised cost, so it diverts traffic. A concession is the same toll with a
  private collector and a term (a later record, §17).

### Incremental graph

`RoadGraph` replaces `RoadNetwork`. It is derived from `roads` on restore, then kept in step
rather than rebuilt:

- **Adjacency lists** per node, ordered by segment id, so every walk is deterministic.
- **Components by union-find.** Adding a segment unions two sets. Removing or closing one
  marks its old component dirty, and the next read relabels only that component with a walk.
  Component ids stay as stable as today's: the lowest node id in each component names it.
- **A version counter** rises on every topology or capacity change. Derived caches (access,
  shortest paths, the utilities' supply pools while they still follow roads) keep the version
  they were built at and rebuild lazily.
- **Building access** comes from the tile → segment index of the tiles around a building's
  footprint, the same rule as today. It is recomputed only for buildings next to segments that
  changed. Today, by contrast, every building is checked every hour.

### Commands

| Command                         | Who                                  | What                                                                                                             |
| ------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `build-road` (existing, widens) | `transportation` or `infrastructure` | gains `design` and `mode: "auto" \| "at-grade" \| "structure"`; plans nodes, splits, structure per tile, cost    |
| `upgrade-road`                  | the owner                            | changes a segment's design (widen or narrow); while works last it keeps `UPGRADE_CAPACITY_SHARE` of its capacity |
| `demolish` (existing)           | the owner                            | removes segments on the tile; merges two neighbours only when every attribute matches, keeping the lower id      |
| `set-road-toll`                 | the owner (or a `regulation` holder) | sets or clears `toll` on segments                                                                                |
| `transfer-road`                 | both governments                     | changes `owner`                                                                                                  |

New `RejectionCode`s: `exceeds-grade`, `insufficient-clearance`, `insufficient-cover`,
`structure-over-building`, `segment-not-found`, `not-owner`.

### Save migration

One save version, the next free one when it lands:

- walk the saved `transport` layer, place a node at every junction, dead end, external
  connection tile and chunk-border crossing, and trace segments between them in row-major order
  of their first tile, so ids are deterministic;
- `street` tiles become `street-2` segments owned by the city government, and `highway` tiles
  become the scenario's highway design, owned as the scenario says;
- every segment is `at-grade`, with flow 0 and condition 1 (or ADR-018's migrated value);
- drop `transport` from the saved layers.

The migrated world's components, access and service are identical to the old ones, and a test
asserts that the next day matches an unmigrated run.

### Diagnostics and renderer

- **Inspector** for a segment: design, lanes, structure, owner, condition, toll, peak flow and
  volume over capacity (from ADR-020), and every refusal of a road plan with its code and the
  offending tile.
- **Line width by lanes**: a segment is drawn as a band `lanes × LANE_PIXELS` wide at the
  current zoom, so an avenue reads wider than a street. Viaducts and bridges are drawn above the
  surface with a shadow, tunnels as dashed outlines, and the colour comes from the design.
- **Changes**: `road-segment` and `road-segment-removed` replace the `tiles` change for the
  transport layer. A segment's peak flow and congestion band reach the page in ADR-020's
  `traffic` change.

### Performance

- No full rebuild: an edit touches the segments in its path and their nodes, at most a few per
  chunk crossed.
- No hourly scan of buildings for access: only buildings near changed segments.
- The saved graph is smaller than the transport layer's populated chunks for typical cities,
  and the derived layer costs nothing in the save.
- A benchmark workload builds and demolishes roads on the 512 × 384 map and asserts that graph
  maintenance stays flat per edit as the map grows.

## Consequences

### Positive

- **Roads carry the attributes §4 lists**, so capacity, speed, ownership, tolls and maintenance
  have one home.
- **Bridges, ramps, tunnels and interchanges** fall out of one rule (a deck between two
  elevations), and lift the step limit where the player pays for them.
- **Incremental**: edits cost the same on a large map as on a small one.
- **One network kernel** that rail and utility lines reuse (ADR-021, ADR-023).

### Negative

- **Two representations** (segments saved, a surface layer derived) must stay in step through
  `World`'s methods. A test rebuilds the layer and compares it after every command.
- **A larger change** than adding attribute layers: every reader of `transport` moves to the
  graph or the derived layer.
- **Straight decks only**: a structure's profile is linear between nodes, so a long, curved
  climb is several segments.

### Neutral

- **Orthogonal geometry stays**: segments follow tile runs; diagonal and curved roads wait for
  a different geometry.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first: the tests land red, then the code.

1. **Road designs and segment maths.** New `roads.ts` (design catalog, length, free-flow time,
   deck profile, structure per tile, cost) and `roads.test.ts`. Pure, new files only.
   _No collision; can start now._
2. **Graph kernel.** New `graph.ts` (`RoadGraph`: adjacency, union-find with dirty relabelling,
   version, split and merge), generic over node and edge records so rail and utilities reuse
   it, and `graph.test.ts`, including a property test where random edits followed by an
   incremental relabel equal a full rebuild. _No collision._
3. **Segments in state.** `types.ts`, `world.ts` (`addSegment`, `splitSegment`,
   `removeSegment`, derived layer, migration), `changes.ts`; `network.ts` gives way to
   `graph.ts`. Tests: migration equivalence, restore rebuilds the layer, determinism.
   _Collides with civitas-tests' queue (integer money, history), which edits `types.ts`,
   `world.ts` and the save version; after them._
4. **Commands.** `build-road` plans nodes and splits; `upgrade-road`, `set-road-toll`,
   `transfer-road`; `demolish` on segments. Tests for every rejection. _Collides with the site
   rules and grading in `commands.ts`, and with ADR-015 step 4 (`build-road` trims parcels);
   land after site rules, before or with ADR-015 step 4._
5. **Structures.** Off-grade modes, clearance and cover, the tile → segments index for decks.
   Tests: a bridge over the estuary, a viaduct over a street with no junction, a tunnel under a
   building, a ramp's grade refusal.
6. **Renderer** (civitas-ui): lane widths, structures, segment inspector, the road tool's
   design and mode pickers.

### Programme order across the transport records

The smallest playable slice is steps 1–4 here plus ADR-020 steps 1–4: roads with lanes and
speed, travel times from districts to the highway entry, and a congestion overlay. Then:

1. ADR-019 1–4, then ADR-020 1–4: **congestion you can see**.
2. ADR-020 5–6: accessibility into ADR-015's rents and civitas-tests' migration.
3. ADR-023 1–3: utility lines that auto-follow new streets, ending ADR-005.
4. ADR-021 1–4: **buses**, then ADR-019 step 5 (structures).
5. ADR-022: freight and the port gateway.
6. ADR-021 5–7: **commuter rail** through the joint authority.
7. ADR-024: fleets, electric vehicles and inspection (stage 6).

## Alternatives Considered

### Keep the tile layer authoritative and add attribute layers

A design-code layer for lanes and speed and a condition layer (ADR-018's), with owner and toll
in side tables keyed by tile.

- **For**: the smallest change; every tile reader keeps working.
- **Against**: no grade separation, since there is one byte per tile. An owner or toll per tile
  can disagree along one stretch, and the graph still needs deriving, now from several layers.

### Derive segments from the tiles each time, with attributes keyed by an anchor tile

Tiles stay authoritative; a segment's attributes live under the coordinates of its first tile.

- **For**: keeps the saved shape.
- **Against**: anchors move when a junction splits a segment or a demolition removes its first
  tile, so attributes get lost or duplicated. There is still no grade separation.

### Free geometry in metres

Polylines in metres, independent of the grid.

- **For**: curves and diagonals.
- **Against**: every site, parcel and building check is tile-based. It needs a second
  geometry engine, and a mismatch with ADR-015's rectangular parcels.

**Recommendation**: the saved segment graph with a derived surface layer, as decided above. It
is the only option that gives grade separation and stable per-segment ownership, and its graph
kernel serves rail and utilities.

## References

- `apps/civitas/docs/design/national-infrastructure.md` §4, §8, §17, §18.
- `apps/civitas/docs/design/simulation-principles.md`, "Performance and Scalability".
- [ADR-005](./ADR-005-utilities-along-road-components.md),
  [ADR-009](./ADR-009-one-byte-elevation-in-two-metre-steps.md),
  [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md),
  [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md),
  [ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md).

## Notes

Open question for the user:

1. **Source of truth**: a saved segment graph with a derived surface layer (recommended), or
   tile layers with attribute layers and no grade separation.

Agreed with the reliability design (ADR-018): road condition follows the answer. With
segments it lives on each segment, and ADR-018 drops its tile layer; with tile layers,
ADR-018's layer stands. A mix of the two, a layer at grade and segments for structures, is ruled
out: it would need two wear paths, two failure schedulers and two migrations for one kind of
asset.
