# ADR-037: A Soil Layer and Finite Resource Deposits

## Status

**Proposed** - 2026-12-20

## Background

The geography principle lists soil characteristics, agricultural potential, and mineral and
energy resources, and asks that geography affect construction costs, agriculture and
development, so that not every place is equally suitable. Today every land tile is the same
ground apart from its height: foundations cost the same on river silt as on the plateau's loess,
rain soaks into every tile alike, and the world holds no material that a quarry or a well could
take and run out of.

## Context

- **Soil is a class per tile; a deposit is a quantity.** A soil class fits a byte easily (a
  catalog of a few dozen classes). A tonnage, a grade or a depth does not, and a deposit must
  deplete exactly, so its quantity has to be an integer stock somewhere other than a byte layer.
- **The default map is a city.** The Ciudad Autónoma de Buenos Aires grows almost no crops and
  mines almost nothing, but its soil decides where foundations cost more and where rain soaks
  in, and the material it builds with (sand from the estuary bed, clay for bricks, the
  calcareous tosca under the plateau) comes from nearby. Agriculture and mining matter at the
  province and country scale, where [ADR-012](./ADR-012-one-detailed-city-and-aggregate-neighbours.md)
  keeps other places as aggregate units.
- **Grading already rewrites the ground** (`grade`, with cut, fill and reclamation), so made
  ground has to be a soil class too.

## Decision

### A `soil` tile layer of catalog classes

A sixth tile layer, `soil`, holds a class code per tile from a `SOIL_CLASSES` catalog in
`catalog.ts`. Each class is data:

| Field              | Unit                | Read by                                                                                                                     |
| ------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `infiltration`     | share               | `hydrology` (recharge) and the stormwater runoff of [ADR-040](./ADR-040-sanitation-and-stormwater-as-a-utility.md)          |
| `bearingCapacity`  | kPa                 | `checkSite` and construction cost: types whose load exceeds it pay for deep foundations                                     |
| `foundationCost`   | per m² of footprint | the extra cost of piled foundations where bearing capacity falls short                                                      |
| `onSiteSanitation` | m³/day per m²       | how much wastewater a cesspit or septic field in it absorbs, [ADR-040](./ADR-040-sanitation-and-stormwater-as-a-utility.md) |
| `cropYield`        | t/ha per crop group | farms, under the month's water balance                                                                                      |
| `waterHolding`     | mm                  | the water a crop can draw between rains                                                                                     |

Building types gain a `load` (kPa on the ground) in their site requirements. A site whose
weakest footprint tile cannot bear the load is not refused: it costs `foundationCost × area`
more, booked as `construction`, and the plan shows why. A type may set `maxFoundationCost` to
refuse instead, with the rejection code `weak-ground`.

`generateTerrain` writes soil from its own `soil` random stream, so existing elevation and
vegetation stay what they are for every seed: alluvial soils in the river valley and the coastal
strip, hydromorphic soils on the lowest wet ground beside water, loess on the plateau, and sand
along the shore. `grade` writes `made-ground` where it fills or reclaims. A building seals its
soil (infiltration 0 while it stands) without changing the class.

### Agriculture reads soil through farms

A `farm` building type (a zone type on `rural` zoning, so private farmers build it when crop
prices and soil make it pay) produces tonnes a month by crop group:
`area × cropYield × water-balance factor`, where the water-balance factor is the share of the
crop's water need met by the month's rainfall, the soil's water holding and any irrigation the
farm draws from the water network. Output sells to the external market, or later to the regional
markets of national-infrastructure.md §16. An aggregate neighbour's agricultural output is the
same formula over its territory's soil summary (hectares per class), so the province of Buenos
Aires produces grain from its soil and rainfall rather than from a fixed number.

### Resource deposits as records

`WorldState.deposits` holds finite stocks:

```ts
interface Deposit {
	id: string;
	/** An id in `RESOURCES`: sand, gravel, clay, limestone, tosca, oil, gas, coal… */
	resource: string;
	/** Tiles it lies under, as rectangles. */
	extent: Rect[];
	/** Metres below the surface of its top. */
	depth: number;
	/** What remains, in the resource's unit (t or m³), as an integer. */
	remaining: number;
	/** Grade or quality, in the resource's unit (share of metal, calorific value…). */
	grade: number;
	/** Whether a survey has found it; an unsurveyed deposit is hidden from every actor. */
	surveyed: boolean;
}
```

`RESOURCES` is a catalog of resource ids with their unit, a price on the external market and an
extraction cost per unit at a reference depth. An **extractor** building type (quarry, sand
dredger, clay pit, oil well) declares `extracts: { resource, perDay }`; placed over a deposit of
that resource, it takes up to `perDay` each day, never more than `remaining`, and stops with the
cause `deposit-exhausted` when the deposit is empty. Extraction sells to the external market or
feeds construction materials once construction has a materials model. Extraction also produces
the emissions and land disturbance that [ADR-039](./ADR-039-emissions-spread-as-derived-fields.md)
counts.

A **survey** command, priced per hectare, reveals the deposits under an area, so finding
resources is a decision with a cost. Scenario deposits may start surveyed.

### Default Buenos Aires values (illustrative)

| Soil class     | Where on the generated map           | Infiltration | Bearing kPa | Foundation cost / m² |
| -------------- | ------------------------------------ | ------------ | ----------- | -------------------- |
| `loess`        | the pampa plateau (the layer's fill) | 0.12         | 150         | 0                    |
| `alluvial`     | river valley and coastal strip       | 0.08         | 60          | 180                  |
| `hydromorphic` | lowest ground beside water           | 0.03         | 40          | 260                  |
| `sand`         | shore                                | 0.30         | 100         | 60                   |
| `made-ground`  | graded fill and reclaimed land       | 0.10         | 50          | 220                  |

Apartments, offices and factories have a load of 100 kPa; houses 40. So a tower on the coastal
strip costs more than on the plateau, the way Puerto Madero's reclaimed ground does.

Deposits on the default map: estuary sand under the sea tiles (surveyed, about 2 million m³ in
reach of a dredger) and tosca and brick clay under part of the plateau (unsurveyed). No
hydrocarbons; a country-scale scenario places them in their basins.

### Storage cost of the one-byte layer

A full `soil` layer on the default 128 × 96 map is 12 chunks of 1 KB, about 16 KB of base64 in a
save. With `loess` as the fill only the chunks along the coast and the river allocate, about
half. On a 512 × 384 map the worst case is 192 chunks, about 260 KB. Deposits are a few records.

### Saves

One save version adds the `soil` layer, `deposits` and the `soil` random stream. The migration
generates soil for the save's own map from its elevation and terrain with the same rules as
`generateTerrain`, so an old save and a new world from the same seed get the same soil, and
marks graded ground it cannot tell apart from natural ground as its natural class. Foundation
costs apply only to construction started after the migration; standing buildings keep what they
paid.

### Performance

Soil is read per tile only where a command or development checks a site, and summed into the
aquifers' infiltration counter on writes. Deposits are indexed by chunk for the extractor lookup.
Farms and extractors run in the existing daily and monthly passes over buildings.

### The renderer

- A **soil overlay**: one categorical colour per class, with the bearing capacity and
  infiltration in the inspector.
- A **deposits overlay**: hatched outlines of surveyed deposits, labelled with the resource and
  the share remaining; unsurveyed ones stay invisible.
- The build preview shows the foundation surcharge and its cause beside the cost.

## Consequences

### Positive

- **Ground differs**: weak ground costs more to build on, permeable ground recharges aquifers
  and drains rain, good soil grows crops.
- **Depletion is exact**: integer stocks run out, and the cause says so.
- **Aggregate places use the same rules**, from a soil summary.

### Negative

- **Another layer to save**, small at city scale.
- **A farm on the city map is rare**: agriculture mostly lives in aggregate neighbours until a
  rural map exists.

### Neutral

- **Survey cost** turns resource discovery into a decision rather than a reveal.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Soil catalog and generation.** `SOIL_CLASSES` in `catalog.ts`, a soil pass in `terrain.ts`
   on its own stream, `terrain.test.ts`: elevation and vegetation stay identical for existing
   seeds, valleys get alluvium. _Touches `terrain.ts`; can start now._
2. **Soil in state.** `LayerName`, the save version and its migration in `world.ts`, `grade`
   writing `made-ground`; tests for an identical migration. _Save version after civitas-tests'
   versions, and before or after ADR-036's, in one agreed order._
3. **Foundations.** `load` in site requirements, the surcharge in `checkSite` and the plan,
   `weak-ground`; tests. _Collides with ADR-015's site steps (civitas-land-tech) in `checkSite`:
   land after them._
4. **Deposits, extractors and survey.** `RESOURCES`, `Deposit`, the `extracts` capability, a
   daily extraction pass, the `survey` command; conservation test that `remaining` plus all
   extracted equals the starting stock. _After integer money._
5. **Farms.** The `farm` type, `rural` zoning, the water-balance factor from ADR-036's
   weather. _After ADR-036 step 2._
6. **Renderer**: soil and deposit overlays, the foundation line in the preview, for civitas-ui.

## Alternatives Considered

### Soil properties as several byte layers

One layer each for infiltration, bearing capacity and fertility.

- **For**: properties vary independently per tile.
- **Against**: three layers instead of one, and a property becomes a quantised byte instead of a
  documented value in a catalog a content pack can extend.

### Deposits as a resource layer plus a richness layer

- **For**: a deposit can take any shape, drawn like terrain.
- **Against**: a byte of richness cannot hold a tonnage, so depletion is approximate; and two
  more layers for a handful of deposits.

### Infinite resources with a falling yield

- **For**: no stock to track.
- **Against**: the principle asks for resource depletion; a stock that never ends is a bonus.

**Recommendation**: one `soil` layer of catalog classes, and deposits as records with integer
stocks revealed by survey.

## References

- `apps/civitas/docs/design/simulation-principles.md`, "Geography, Climate, and Environment".
- [ADR-012](./ADR-012-one-detailed-city-and-aggregate-neighbours.md): aggregate neighbours.
- [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md): site checks and appraisal.
- [ADR-036](./ADR-036-seasonal-climate-and-water-sources.md): rainfall and aquifers.

## Notes

Open questions for the user, each needing an answer before this record is accepted:

1. Do farms appear on the detailed city map under `rural` zoning, or only in aggregate regions
   until a rural map exists (recommended: soil on the map now for foundations and drainage,
   farms in aggregate regions)?
2. Are deposits hidden until a paid survey (recommended), or always visible?
