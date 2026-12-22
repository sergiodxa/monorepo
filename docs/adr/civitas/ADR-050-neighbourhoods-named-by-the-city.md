# ADR-050: Neighbourhoods Named by the City

## Status

**Accepted** - 2026-12-22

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

### Areas are what main roads and water enclose

The land is divided into **areas** (the word "parcel" already names a plot of land in `land.ts`):
the connected land left once water and every road of avenue class or above (avenue, arterial,
highway, freeway) are taken out. Streets do not divide. Rail divides too once rail has tiles of
its own; today a rail line is a transit route over roads.

- An area of more than `MAX_AREA_TILES` (96×96 tiles, about a kilometre across) is cut along a
  grid of `NEIGHBOURHOOD_BLOCK_TILES` (64 tiles, 640 m), so a city laid out with streets alone
  still gets several neighbourhoods.
- An area of fewer than `MIN_AREA_TILES` (20×20) joins the area it touches most across up to
  three road tiles, so a sliver between an avenue and the shore belongs to the land beside it.
- A dividing road tile answers with the area beside it, so a building or a segment on it still
  has a place; water answers none.

Areas are derived and never saved: a runtime `Int32Array` of one label per tile, numbered in row
order, divided again only when the ground or a dividing road tile changes (a hash of the
dividing tiles tells a new street from a new avenue). On a 1,420×1,420 map dividing takes about
130 ms, on an edit the player makes rarely; a million lookups take 10 ms.

### A neighbourhood is a saved name pinned to an anchor tile

```text
Neighbourhood { id, name, anchor, feature, namedBy: "city" | "player", founded, mergedInto? }
```

An area belongs to the neighbourhood whose **anchor** lies inside it. Membership is derived;
only the record is saved.

- **Founding a name.** At each month's start, an area with no anchor where at least
  `NEIGHBOURHOOD_MIN_RESIDENTS` (100) live or `NEIGHBOURHOOD_MIN_WORKERS` (100) work gets a
  neighbourhood. Its anchor is the centre of its first building in row order, and never moves.
  Empty land stays unnamed.
- **Splitting.** When a new main road cuts an area in two, the part holding the anchor keeps the
  name; the other part gets a new one once enough people live or work there.
- **Merging.** When a dividing road goes and two anchored areas join, the older neighbourhood
  names the joined area. The newer one is marked `mergedInto` the older, and comes back with its
  name when the road returns.
- **Emptying.** A neighbourhood keeps its name while its area is empty, so it is there if people
  come back. Its summary then has no label point, and the map may leave the name undrawn.

Adding a block or a street never moves an anchor or changes an area, so names stay where
players learned them.

### Names are invented and Rioplatense

A name is drawn from the world's `names` random stream when the neighbourhood is founded
(`neighbourhood-names.ts`):

- "Villa" and an invented family ("Villa Arrieta"), "Barrio" and a saint or a hope ("Barrio La
  Concordia"), "Parque" and a tree;
- plural trees and birds: "Los Tilos", "Las Acacias", "Los Horneros";
- place-led names, more often than not, for an area by the water ("Ribera de …", "Bajo …",
  "Costanera …", "Los Juncos") or a highway ("Empalme …", "Cruce …", "Kilómetro 29").

Names are unique within a city in any letter case; after repeated clashes a name takes a numeral
("Los Tilos II"). The barrios of the city of Buenos Aires are never drawn. The feature behind a
name is kept on the record, so an advisor can say "by the river". The lists are module data;
moving them into content packs, so a scenario or language brings its own, is a later step.

### The player renames, and later redraws

`rename-neighbourhood { neighbourhood, name }` needs urban planning powers. The name is trimmed,
at most 40 characters and held by no other neighbourhood; the record is marked `player` and the
city never replaces it. Redrawing limits comes in a later step: the player's limits would be
saved as tile rectangles assigned to a neighbourhood, taking precedence over areas.

### Queries

- `neighbourhoodAt(world, tile)`: the neighbourhood, or null on water and unnamed land; an
  array read.
- `neighbourhoodOf(world, building)`: at the footprint's centre.
- `neighbourhoods(world)`: every neighbourhood carrying an area, oldest first, with its
  residents, workers and label point (the building centre nearest the mean of its buildings).

### Changes

A `neighbourhood` change carries a copy of the record and an `event`: `founded`, `merged`,
`parted` or `renamed`. The page announces a founding ("Los Tilos is born") and a merger, and
offers the rename right there.

### Saves

Save version 38 adds `neighbourhoods: Neighbourhood[]`. A migrated save starts with none and the
city names its own at the next month's start, from the city as it stands then.

### Founding sizes in the scenarios

The starter city gets its first name once about a hundred people live or work in one area. The
developed Buenos Aires start, about 400 residents within some 320 m, opens with one
neighbourhood. Two or three there would need neighbourhoods about 150 m across, which on a city
of ten million would give tens of thousands of names; the second comes as the town grows past
its first block.

## Consequences

### Positive

- Advisors, the inspector and the page can name places, by tile or by building.
- Names follow the city's real divisions and stay put as it grows.
- Lookup is constant time; the division runs only on rare edits to main roads or water.

### Negative

- A runtime map of one int per tile: 8 MB on a 1,420² map.
- A city without avenues gets square neighbourhoods from the block grid until the player lays
  main roads.

### Neutral

- Monthly founding reads every building once; the thresholds and block size are constants a
  setting can take over if play asks for it.

## Implementation Plan

1. **Done.** Areas, names, saved records, monthly founding, merging and parting,
   `rename-neighbourhood`, queries and the change.
2. civitas-ui draws names at label points and offers the rename where a founding is announced.
3. Names in content packs.
4. Player-drawn limits.

## Alternatives Considered

### Name the districts

The districts are 32-tile squares. Naming them would give a 1,420² map about 2,000 names, with
limits that cut streets and river banks in half. Grouping them into fixed blocks of districts
keeps the square shapes.

### Voronoi cells around seeded points

Even, but blind to the river and the main roads, and a new point moves every limit near it.

### Recompute names from the current partition each month

Simple, but a block added at an area's edge could hand a name to its neighbour. Anchors keep a
name on the ground where it was given.

### Smaller neighbourhoods so the first town opens with several

Blocks of 150 m would name the developed start's streets into two or three neighbourhoods, and a
large city into tens of thousands. Neighbourhoods sized like a city's barrios read better as the
city grows, which is where names matter most.
