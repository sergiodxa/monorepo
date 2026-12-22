# ADR-049: Neighbourhoods Named by the City

## Status

**Proposed** - 2026-12-22

## Background

The advisors ([ADR-048](./ADR-048-advisors-speak-for-the-city.md)) need to say where something
happens: "in Los Tilos the lights keep going out". Nothing in the city has a name a person would
use. The map is divided into districts, one per 32-tile chunk (`zones.ts`), which index the travel
skims and the land-value grid. Those squares cut across streets and rivers, and a 1,420×1,420
map has about 2,000 of them, so they are an index for matrices, not places people name.

## Context

- A neighbourhood should be a place a resident recognises: bounded by what divides a city on the
  ground (the river, the coast, main roads, rail), a few hundred metres to a couple of kilometres
  across, and only where people live or work.
- Names must stay put. A block added at the edge, a street laid inside, a month passing must not
  move or rename a neighbourhood. A neighbourhood splits or merges only when its main roads or
  water change.
- The player renames a neighbourhood, and later redraws its limits.
- Any tile answers which neighbourhood it lies in, in constant time, on a 1,420×1,420 map.
- Determinism: the same seed and commands give the same neighbourhoods and names, and a restored
  save answers the same.

## Decision

### Districts stay; neighbourhoods are a layer for people

Districts keep their job: fixed squares with a compact index for the travel matrices and the
land-value grid, which need a uniform size and a stable index. Neighbourhoods are a separate
partition for the advisors, the map labels, the inspector and the page. A neighbourhood
aggregates over buildings and tiles, never over district matrices, so neither constrains the
other.

### Parcels are what main roads and water enclose

The land is divided into **parcels**: the connected land tiles left after removing barriers,
where a barrier is water, rail, and any road of class avenue or above (avenue, arterial,
highway, freeway). Streets do not divide. A parcel larger than `MAX_PARCEL_TILES` (about 1.5 km
across) is cut along the district grid into pieces of 2×2 districts, so a city laid out with
streets alone still gets several neighbourhoods. A parcel smaller than `MIN_PARCEL_TILES` (a
couple of blocks) joins the neighbour it shares the longest border with.

Parcels are derived and never saved. A runtime `Int32Array` maps each tile to its parcel. It is
rebuilt only when a barrier changes: water, rail, or a road tile of avenue class or above. That
is one flood fill over the map, about 2 million tiles at 1,420², tens of milliseconds, on an edit
the player makes rarely. Laying streets or buildings leaves it untouched.

### A neighbourhood is a saved name pinned to an anchor tile

```text
Neighbourhood { id, name, anchor: Point, origin: "generated" | "player", founded: minute }
```

A parcel belongs to the neighbourhood whose **anchor** lies inside it. Membership is derived;
only the record is saved.

- **Founding a name.** At each month's start, a parcel with no anchor that holds at least
  `NEIGHBOURHOOD_MIN_RESIDENTS` residents or `NEIGHBOURHOOD_MIN_JOBS` jobs gets a neighbourhood.
  Its anchor is the parcel's first developed tile in row order at that moment, and never moves.
- **Splitting.** When a new main road cuts a parcel in two, the part holding the anchor keeps the
  name; the other part gets a new one once it qualifies.
- **Merging.** When a barrier goes and two anchored parcels join, the older neighbourhood (lower
  id) names the joined parcel. The newer one stays on record, dormant, and comes back with its
  name if the barrier returns.
- **Abandonment.** A neighbourhood is kept while its parcel is empty, so a name outlives a
  demolition.

Adding a block never moves an anchor, so names stay where players learned them.

### Names are invented and Rioplatense

A name is drawn from the world's `names` random stream when the neighbourhood is founded, from
patterns in content data (`content/names.ts`), so a scenario or language can bring its own:

- a prefix and a body: "Villa" + an invented surname ("Villa Arrieta"), "Barrio" + a saint or
  virtue, "Parque" + a tree;
- a plural natural name: "Los Tilos", "Las Acacias", "Los Paraísos";
- a place-led name when the parcel touches a feature: "Ribera de …" or "Bajo …" by the river,
  "Costanera …" by the coast, "Empalme …" or "Cruce …" by a highway junction.

Names are unique within a city, and the lists leave out the names of real Buenos Aires barrios.
The feature that shaped a place-led name is kept, so an advisor can say "by the river".

### The player renames and redraws

`rename-neighbourhood` sets a name and marks it `player`; it is never regenerated. Redrawing
limits comes in a later step: the player's limits are saved as tile rectangles assigned to a
neighbourhood, and they take precedence over parcels where they lie.

### Queries

- `neighbourhoodAt(world, tile)`: the neighbourhood id, or null outside every one; an array read.
- `neighbourhoodOf(world, building)`: at the footprint's centre.
- `neighbourhoods(world)`: every live neighbourhood with its name, anchor, feature, label point
  (the developed tile nearest its parcel's centroid), residents and jobs, recomputed when
  membership or the census changes.

### Saves

One save version adds `neighbourhoods: Neighbourhood[]` and the `names` random stream, taking
main's version plus one when it lands. A migrated save founds its neighbourhoods at load from its
current city, in row order, so the same save always gets the same names.

### The renderer

civitas-ui draws each live neighbourhood's name at its label point, and its limits on hover or in
a neighbourhood overlay. A `neighbourhoods` change carries records whose name, membership or
label point changed.

## Consequences

### Positive

- Advisors, the inspector and the page can name places, and civitas-docs gets `name` plus a
  lookup by tile or building.
- Names follow the city's real divisions and stay put as it grows.
- Lookup is constant time; the flood fill runs only on rare edits to main roads or water.

### Negative

- A runtime map of one int per tile: 8 MB on a 1,420² map.
- A city without avenues gets square neighbourhoods from the district fallback until the player
  lays main roads.

### Neutral

- The thresholds, the patterns and the barrier classes are scenario data.

## Implementation Plan

1. **Parcels.** `neighbourhoods.ts` with barriers, the flood fill, merging small parcels and
   splitting large ones, and the barrier revision on `World`; tests on a river, an avenue
   dividing a grid and a streets-only city.
2. **Names.** `content/names.ts` and the generator; tests that names are unique, avoid the
   reserved list and use the feature they touch.
3. **Records in state.** The save version, founding at month start, splitting and merging,
   `rename-neighbourhood`; tests that a restored save gives the same names, and that adding a
   block or a street changes nothing.
4. **Queries and the change** for the advisors and civitas-ui.
5. **Player-drawn limits**, later.

## Alternatives Considered

### Name the districts

The districts are 32-tile squares. Naming them would give a 1,420² map about 2,000 names, with
limits that cut streets and river banks in half. Grouping them into fixed blocks of districts
keeps the square shapes.

### Voronoi cells around seeded points

Even, but blind to the river and the main roads, and a new point moves every limit near it.

### Recompute names from the current partition each month

Simple, but a block added at a parcel's edge could hand a name to its neighbour. Anchors keep a
name on the ground where it was given.
