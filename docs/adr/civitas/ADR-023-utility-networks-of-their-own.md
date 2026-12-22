# ADR-023: Utility Networks of Their Own

## Status

**Accepted** - 2026-12-20

## Background

[ADR-005](./ADR-005-utilities-along-road-components.md) made each road component one grid for
electricity and water, as a temporary simplification: a road cut also cuts power and water,
utilities cannot run where no road does, and there are no losses, line capacities or
substations. national-infrastructure.md §10, §12 and §18 ask for distinct utility networks
with transmission, distribution, capacity, losses and outages. The roadmap places them in
stage 1.

This record belongs with transport because it reuses the network kernel of
[ADR-019](./ADR-019-roads-as-a-segment-graph.md). How networks wear, fail and recover belongs to
[ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md) (reliability), which this
record builds on rather than repeats.

## Context

- The principles ask that the player not micromanage utility connections. Today, laying a
  street brings power and water with it, and that should remain the default.
- `utilities` reads only components, producers and consumers. Systems read service through
  `building.service`, so ADR-005 promised that replacing it changes the utilities system only.
- Pumps already need power; ADR-018 generalises inputs and adds backup power, reserves and
  emergency imports.
- civitas-geo is designing elevation and water; pumping head and gravity sewers will need it.

## Decision

### Networks on the shared kernel

Electricity and water each get a graph with the shape of ADR-019's roads:

```ts
interface UtilitySegment {
	id: string;
	from: string;
	to: string;
	via: Point[];
	/** A line or pipe design: capacity (kW or m³ a day), loss per km, cost, maintenance. */
	design: string;
	/** Buried or overhead along any tile; overhead lines may cross open land and water. */
	placement: "buried" | "overhead";
	owner: string;
}

/** WorldState gains, per utility: */
utilities: {
	electricity: {
		nodes: Record<string, UtilityNode>;
		segments: Record<string, UtilitySegment>;
	}
	water: {
		nodes: Record<string, UtilityNode>;
		segments: Record<string, UtilitySegment>;
	}
}
```

- **Designs** are catalog data: distribution feeder and transmission line (kW, loss per km),
  water main and trunk main (m³ a day). A **substation** is a building type that joins
  transmission to distribution, with a capacity in kW. A pumping station joins trunk to main.
- **A building connects** when a segment of each network runs along its footprint's edge, the
  same edge rule as road access. Service drops are not modelled.
- **A segment may share a tile** with a road, another utility or open land, but never a
  building. Utilities occupy no surface use, so they need no parcel (they run in the road
  reserve or an easement).

### Streets bring utilities by default

The default keeps today's play: **`build-road` also lays a distribution feeder and a water main
along the new street**, added to its cost, while the owner's policy `utilitiesFollowStreets` is
on (the default). Turning it off, or laying lines alone with `build-line` and `build-pipe`, gives
full control. A line across fields to a remote plant, or a trunk main from a river intake, no
longer needs a road.

### Flows

Solved per network component, only when the component is dirty: its topology, its producers'
availability or its demand changed. A steady city skips the solve on most hours.

1. **Stage 1, pooling** (the first step): each utility component pools supply and shares it in
   proportion, exactly ADR-005's rule, but over utility components instead of road components.
   A road cut no longer cuts power, and a line cut does.
2. **Stage 2, capacity and losses**: flow along a **shortest-loss tree**, re-routed around
   full lines in a few rounds. Each round grows one tree from every source at once (plants at
   cost 0, the regional import at a fixed cost so local supply is used first), with Dijkstra on
   a segment's loss as its weight and ties broken by node order. Demand, grown by each
   segment's losses, is summed from the leaves to the sources. A segment carrying more than its
   design's capacity limits every consumer below it to `capacity / carried`, and that segment
   is named as the cause. Each full segment's weight then rises by how far it is over, and the
   next round routes around it where the mesh allows. Up to `FLOW_ROUNDS` (5) rounds run,
   stopping when nothing is short, and the round that delivers most is kept. Supply stays
   pooled as in stage 1: when the component's plants and import fall short of what the lines
   deliver plus their losses, every consumer gets the same share of it.
3. **Water head**, once civitas-geo's elevation lands: pumping energy per m³ is proportional to
   the lift between source and consumer, read as electricity demand of the pumping station.
   Gravity sewers wait for the wastewater record.

Detailed electrical engineering stays out, as §10 allows: no voltages, no reactive power, no AC
power flow.

### Ownership, maintenance and reliability

- **The owner** is whoever laid it (the street's owner under the default policy). In
  `ARGENTINA` the city owns distribution; the regional import's line is the scenario's.
- **Condition, required maintenance, failures, repair queues, backup and emergency imports** are
  ADR-018's, applied to utility segments and substations exactly as to buildings: per-segment
  condition, one failure check per segment, capacity lowered by condition. A failed segment
  leaves its graph, and the next solve shows who lost service. A meshed network (two feeders
  to one district) survives it; a radial one does not. That is the redundancy ADR-018 asks to
  emerge from structure.
- **Single points of failure** are graph bridges (edges whose removal splits a component),
  found with Tarjan's algorithm when a component is solved, and listed in diagnostics.

### Ownership table

| State                            | Owner                                                                            |
| -------------------------------- | -------------------------------------------------------------------------------- |
| utility nodes and segments       | commands (`build-line`, `build-pipe`, `build-road` under the policy, `demolish`) |
| service, dispatch, losses, meter | `utilities` (hourly, dirty components only)                                      |
| condition, outages, maintenance  | `reliability` (ADR-018)                                                          |

### Commands

`build-line`, `build-pipe` (design and placement), `upgrade-utility` (design), `demolish` on a
utility tile (with a target selector when several networks share it), `set-utility-policy`
(`utilitiesFollowStreets`). New `RejectionCode`s: `utility-over-building`,
`segment-not-found`, `not-owner`.

### Save migration

One save version, after ADR-019's:

- each road segment gets a feeder and a main of the default design along its path, owned by the
  road's owner, so the utility components equal the road components;
- the electricity and water import connections attach to the utility nodes at the highway
  entry tile;
- pooling (flow stage 1) on equal components gives every building the same service, and a test
  asserts the next day matches an unmigrated run.

### Diagnostics

- **Why a building lacks power or water**: not connected (no line along it); its component's
  supply short (with producers and imports listed); a segment at capacity upstream (stage 2,
  naming it); a failed asset (ADR-018's cause as parent).
- **Network health**: losses as a share of supply, segments above `HIGH_LOAD_THRESHOLD`, and
  the list of single points of failure.

### Renderer

- A **utilities view** that draws lines and pipes in their own colours, with width by
  capacity, and fades roads. Load is coloured by utilisation, failed segments are red, and
  single points of failure are marked.
- **Changes**: `utility-segment` and `utility-segment-removed`, and a `utility-load` change
  for segments whose band changed.

### Performance

- Union-find components and dirty flags from ADR-019's kernel; solve only dirty components.
- Stage 2 runs per dirty component. One round costs one Dijkstra and two passes over the tree,
  O(E log V), so it stays inside an hour's budget at the 10-million-resident target.
- **Benchmark** (synthetic street grid, an intersection every 4 tiles, a node of demand 20 at
  each, a substation every 8 blocks, one segment in 7 at a tight capacity; Bun on an M-series
  Mac):

  | Map         | Nodes   | Segments | Min-cost flow (successive shortest paths) | Tree, 1 round        | Tree, 5 rounds       |
  | ----------- | ------- | -------- | ----------------------------------------- | -------------------- | -------------------- |
  | 512 × 384   | 12,288  | 24,352   | 16.5 s, delivers 100%                     | 6 ms, delivers 97.8% | 20 ms, delivers 100% |
  | 1400 × 1400 | 122,500 | 244,300  | about 40 min (extrapolated)               | 62 ms, 98.1%         | 277 ms, 99.97%       |

  Successive shortest paths needs one augmentation per consumer node, so it cannot run hourly
  on either map. The tree never loads a segment past its capacity, so it can under-deliver but
  never over-deliver. Five rounds already match the exact optimum on the smaller map.

- Per-building connection is recomputed only next to changed segments.

## Consequences

### Positive

- **ADR-005 ends**: roads and utilities fail and grow apart, as they do.
- **Capacity, losses and single points of failure** give the player reasons to build
  substations, trunk mains and loops.
- **Play stays simple** with the default policy: a street still brings power and water.

### Negative

- **Three networks to keep in step** with commands and the renderer.
- **Stage 2's flow** approximates the optimum: in a congested mesh it can serve slightly less
  than an exact flow would (0.03% on the benchmark's 1400 × 1400 grid).

### Neutral

- Wastewater, stormwater, telecoms and district heating are more networks on the same kernel,
  each its own record when it comes.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Utility networks in state, pooling over them.** `types.ts`, migration, the
   `utilitiesFollowStreets` policy in `build-road`, `systems/utilities.ts` reads utility
   components; tests: migration equivalence, a road cut keeps power, a line cut drops it.
   _After ADR-019 step 4; collides with ADR-018 steps 3 and 8 in `systems/utilities.ts`, so
   land before ADR-018 step 8 and coordinate with civitas-land-tech._
2. **Line and pipe commands** and substations; renderer's utilities view (civitas-ui).
3. **Dirty-component solving** with a call-count test that a steady city skips solves.
4. **Stage 2 flow**: capacities, losses, upstream shortfall causes; Tarjan bridges. The
   benchmark above chose the tree method over min-cost flow.
5. **Pumping head** with civitas-geo's elevation.

## Alternatives Considered

### Keep ADR-005 until reliability needs more

- **For**: no work now.
- **Against**: ADR-018's road closures would cut power and water, making every road failure a
  utility failure, which is the coupling ADR-005 already marks as wrong.

### Utilities as coverage radii from plants and substations

- **For**: simple to place.
- **Against**: no network structure, so no redundancy, no single points of failure and no
  line capacity; resilience could not emerge from structure.

### Put this in a separate utilities record owned by the reliability work

- **For**: reliability and utilities share failure propagation.
- **Against**: the topology, placement, commands and migration share ADR-019's kernel and
  migrate from road segments, so they land together with roads. Failure behaviour stays in
  ADR-018 either way.

**Recommendation**: separate networks on the road kernel, auto-laid along new streets by
default, pooling first and capacity-constrained flow second, as decided above.

## References

- `apps/civitas/docs/design/national-infrastructure.md` §3, §10, §12, §18.
- `apps/civitas/docs/design/simulation-principles.md`, "Gameplay and Accessibility" and
  "Reliability and System Resilience".
- [ADR-005](./ADR-005-utilities-along-road-components.md),
  [ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md),
  [ADR-019](./ADR-019-roads-as-a-segment-graph.md).

## Notes

The user chose (2026-12-20): every new street lays power and water along it automatically,
and a city policy switches that off so the player lays lines and pipes by hand.
