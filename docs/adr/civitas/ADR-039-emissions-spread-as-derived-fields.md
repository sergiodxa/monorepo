# ADR-039: Emissions as Data, Spread as Derived Fields

## Status

**Accepted** - 2026-12-20

## Background

The geography principle says infrastructure has environmental consequences (pollution, water
consumption, land use, noise and resource depletion), and the design principle says effects come
from mechanisms, with parks providing environmental benefits that "may influence residential
desirability". Today a factory next to a house changes nothing for the household, a highway is as
quiet as a lane, and nothing records what the city consumes of its land or its aquifers.

## Context

- **Emissions are flows from sources the catalog already knows**: buildings and roads. Their
  concentrations and levels are derived: given every source, the field is a pure function of
  where the sources are and what they emit. A save need not hold them.
- **Spread differs by medium.** Air pollution disperses and adds linearly; noise adds on an
  energy scale and falls with distance; water pollution travels through pipes and water bodies,
  not across tiles.
- **Effects have to go through channels other systems own**: health
  ([ADR-035](./ADR-035-healthcare-demand-capacity-and-claims.md)'s health model), households' choices (civitas-tests' cause-driven migration and ADR-015's land market)
  and labour (sickness absence). An environment system that edited cohorts or rents directly would
  break the system boundaries.
- **Traffic does not exist yet.** [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md)
  proposes weekly assigned volumes per road segment; until it lands, a road's emission has to
  come from an assumption per road class.

## Decision

### Sources declare emissions as capabilities

`Capabilities` gains physical emission rates at full operation:

| Capability      | Unit                    | Example (illustrative)                         |
| --------------- | ----------------------- | ---------------------------------------------- |
| `pm25`          | kg/day                  | diesel generator 2.0; factory 1.2; house 0.002 |
| `nox`           | kg/day                  | diesel generator 25; factory 6                 |
| `soundPower`    | dB(A) sound power level | factory 100; generator 105; port 108           |
| `wastewater`    | share of water returned | house 0.8 (read by ADR-040)                    |
| `pollutantLoad` | kg BOD and kg N per m³  | domestic 0.3 BOD, 0.05 N (read by ADR-040)     |

An emission scales with the building's efficiency, so an idle plant is quiet. A technology
([ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md)) changes a rate with the
same multiplicative effects it uses for demand, so a filter or a quieter machine is an improving
technology. Road classes declare emission and sound power per vehicle and a **default traffic per
class** (vehicles a day), a documented assumption that ADR-020's assigned segment volumes
replace when they land; a segment's volume change then restamps its tiles.

### Air: a ground-level plume over a coarse grid

Air quality lives on a grid of **cells** of `AIR_CELL_TILES` × `AIR_CELL_TILES` tiles (4 × 4, so
40 m on the default map). A source adds to every cell within `AIR_KERNEL_RADIUS` what a
ground-level plume averaged over the wind's directions leaves there:

```text
concentration = background + Σ sources Q × PLUME_FACTOR × lean ÷ (wind speed × r²)
              − deposition by trees and parks in the cell
```

in µg/m³, where `Q` is the emission in µg/s, `r` the distance (at least half a cell), and
`PLUME_FACTOR = √(2/π) ÷ (2π × 0.06)` follows from a plume whose depth grows as 0.06 r in neutral
air. `lean` is `1 + WIND_SKEW × cos θ` toward this month's prevailing wind
([ADR-036](./ADR-036-seasonal-climate-and-water-sources.md)), so air downwind of a source is
dirtier than air upwind. A road releases its emissions along its length. Trees and park
footprints remove a documented mass per m² of canopy a year from their own cell. `background` is
the regional concentration from beyond the map, in scenario data.

### Noise: energy sums with distance attenuation

Noise lives on the same cells as **sound energy** (10^(L/10)), so sources add and subtract
linearly: a building is a point source, attenuating as `soundPower − 20 log10(r) − 11`; a road
tile is a segment of a line source, `soundPower per metre − 10 log10(r) − 8`. A cell's level in
dB(A) is `10 log10(sum of energies)`, read as the day–evening–night level Lden by applying the
class's documented night share. Screening by buildings is left out at first.

### Fields are kept incrementally and never saved

A new `environment` module keeps the air and noise fields as `Float32Array`s owned by the
runtime `World`, beside the occupancy index. When a source is added, removed or changes its
output (efficiency, technology, traffic), it **stamps** its kernel's contribution off and on:
cost proportional to the kernel's area, never to the map. On restore every source is stamped
once. A building's **exposure** (concentration and Lden at its footprint's centre) is cached and
recomputed only for buildings within the kernel radius of a changed source.

### Water pollution follows the pipes

Wastewater, its loads and where it ends up are [ADR-040](./ADR-040-sanitation-and-stormwater-as-a-utility.md)'s.
Water bodies carry lumped stocks: each river reach and the estuary's coastal zone holds pollutant
masses (`bod`, `nitrogen`, `faecal` in log units), which receive outfall loads, decay at
documented first-order rates, and are diluted by this month's flow; the unconfined aquifer holds
its nitrate stock ([ADR-036](./ADR-036-seasonal-climate-and-water-sources.md)).
These stocks are authoritative and saved.

### Water consumption, land use and depletion are accounts

The `environment` system publishes, monthly, a set of **environmental accounts** that history
keeps:

- **water**: abstraction by source (wells, river, estuary, imports) against recharge and the
  environmental flow, and losses from mains;
- **land use**: hectares by cover (sealed by buildings, sealed by roads, vegetated, farmed, water,
  bare) and the vegetation cleared this month, kept as counters by the `World` write methods;
- **depletion**: each deposit's and aquifer's remaining stock and years left at this month's
  rate;
- **emissions**: tonnes of PM2.5 and NOx by source category, and population-weighted exposure.

Land use acts through the channels it physically has: sealed ground raises runoff and lowers
recharge, trees deposit particles and shade, farmed land produces crops. It has no separate
score.

### Effects go only through modelled channels

| Effect       | Channel                                                                                                                                                                                                                                                                       | Owner                      |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Health       | residents' population-weighted exposure to PM2.5 and road noise, and untreated water or sewage contact, become extra episodes of care by age band from documented exposure–response functions; ADR-035 treats them or counts them untreated, and its excess mortality follows | ADR-035's health model     |
| Desirability | households weigh each home's PM2.5, Lden, flood expected annual damage and sanitation service in their choice of home, as attributes with a documented willingness to pay per household profile                                                                               | the household choice model |
| Rents        | the same willingness to pay enters the land market's appraisal, so a noisy or polluted lot rents for less because households bid less                                                                                                                                         | ADR-015's land market      |
| Productivity | sickness absence days from the health model reduce effective labour; floods and water or sanitation shortfalls take buildings out of service through efficiency; nothing multiplies output directly                                                                           | census and indicators      |

The environment system computes exposures and offers them as **queries** (`exposureOf(building)`,
`populationExposure()`) that owners read in [ADR-025](./ADR-025-system-ownership-and-tick-phases.md)'s
phases; it writes no cohort, rent or job. Deaths that the health model attributes
to pollution are booked under their cause in the population ledger, so the page can say why.

Until the health model and the choice model exist, the exposures are reported and drive nothing;
each channel lands with the model that owns it.

### Default Buenos Aires values (illustrative, to calibrate)

| Constant                             | Value                          | Reason                                                      |
| ------------------------------------ | ------------------------------ | ----------------------------------------------------------- |
| `background` PM2.5                   | 14 µg/m³                       | an annual urban background of that order for the metro area |
| Plume depth growth                   | 0.06 per metre travelled       | σz in neutral air near the ground                           |
| Through traffic, arterial / motorway | 8,000 / 30,000–40,000 veh/day  | regional traffic the commuting model leaves out             |
| PM2.5 mortality relative risk        | 1.08 per 10 µg/m³              | long-term all-cause mortality, adults 30+, above 5 µg/m³    |
| Road-noise heart disease risk        | 1.08 per 10 dB                 | above Lden 53 dB                                            |
| Noise willingness to pay             | 0.6% of rent per dB            | above Lden 55 dB, a typical hedonic estimate                |
| Default traffic, street / highway    | 2,000 / 40,000 veh/day         | until civitas-transport measures it                         |
| Tree deposition                      | 1 g PM2.5 per m² canopy a year | a literature order of magnitude                             |

### Saves

The fields and exposures are derived and not saved. One save version adds the water-body
pollutant stocks (zero for a migrated save, filling from its outfalls) and the environmental
accounts to history, in the shape civitas-tests' history work defines. Emission capabilities are
catalog data and need no migration.

### Performance

Stamping costs one kernel per changed source: at a radius of 8 cells, 200 cells per source. A
city of 2,000 buildings rebuilds both fields on restore in about 800,000 cell updates, once.
Daily systems read cached exposures; the monthly accounts read counters. Nothing scans tiles.

### The renderer

- An **air overlay**: PM2.5 as a sequential tint over cells, against the WHO guideline, with each
  source's share in the inspector.
- A **noise overlay**: Lden in 5 dB bands from 50 to 75, the classic noise-map palette.
- A **water-quality overlay**: river reaches and the coastal zone coloured by pollutant stock,
  outfalls as markers.
- An **environment panel**: the monthly accounts as charts (abstraction against recharge, land
  by cover, depletion, emissions by source).

The page requests a field once when its overlay opens and then receives the dirty cells as a
`field` change; the field is never pushed per frame.

## Consequences

### Positive

- **Trade-offs appear on the map**: a factory near homes lowers their rents and raises their
  health demand; a ring of trees or a quieter technology changes both through their mechanisms.
- **Cheap and incremental**, with no saved fields.
- **One source of truth for effects**: health, choice and rents read exposures; none invents its
  own penalty.

### Negative

- **Coarse physics**: a wind-averaged plume and free-field noise ignore street canyons, inversions and
  screening.
- **Effects wait for their owners**: until health and choice models land, pollution is only
  reported.
- **Traffic is assumed** per road class until civitas-transport measures it.

### Neutral

- **Every coefficient is scenario data**, so an experiment can compare a strict and a lax
  willingness to pay, or a different exposure–response function.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Kernels and fields.** New `environment.ts` with the air and noise kernels and a `Field`
   that stamps and unstamps; tests that stamping then unstamping returns to background, that
   noise sums on an energy scale, and that a kernel's weights sum to one. _New file; can start
   now._
2. **Emission capabilities.** `catalog.ts` rates for existing types and road classes, documented
   constants; a test that every type with jobs or production declares its emissions or none
   explicitly. _Three-line catalog changes; collides with ADR-016 step 1 in `catalog.ts`:
   coordinate the order with civitas-land-tech._
3. **Fields on the World.** Stamping from `addBuilding`, `removeBuilding`, road writes and
   efficiency changes; rebuild on restore; a test that a restored world's fields equal the
   original's. _Touches `world.ts`'s write methods: after civitas-tests' current queue._
4. **Exposure queries and accounts.** `exposureOf`, `populationExposure`, the monthly accounts;
   accounts into history. _After civitas-tests' history step._
5. **Water-body stocks**, with ADR-040's outfalls. _After ADR-040 step 3._
6. **Channels**: extra episodes of care (with ADR-035's demand step), household
   willingness to pay (with civitas-tests' choice model), appraisal (with ADR-015's land
   market). _Each lands in its owner's step._
7. **Renderer**: overlays, panel and the `field` change, for civitas-ui.

## Alternatives Considered

### A box model through the mixed layer

Spreading each emission over an exponential kernel and diluting it through an 800 m daytime mixed
layer is simpler, but near-source air stays shallow: the box model put a factory's neighbours
within a hundredth of a µg/m³ of the background, so industry would never show on the map or in
rents. The plume keeps the same cells and stamping, with the concentration ground-level sources
actually leave near them.

### Pollution and noise as saved byte layers updated each tick

- **For**: drawn like any layer; no derivation.
- **Against**: a full-grid diffusion per tick, saved state that is derivable, and a byte too
  coarse for a concentration.

### A desirability score per tile

One "land value" or "happiness" number per tile that pollution lowers and parks raise.

- **For**: one number to read and draw.
- **Against**: the unexplained bonus the principles forbid; households of different profiles
  cannot value the same place differently.

### Full Gaussian plume and ISO 9613 noise

- **For**: closer to engineering practice.
- **Against**: more parameters than the game can calibrate, and per-source costs that scale with
  stability classes and receptors.

**Recommendation**: emissions as capabilities, air and noise as incrementally stamped derived
fields on coarse cells, water pollution through pipes and lumped water bodies, and effects only
through health, household choice, rents and labour.

## References

- `apps/civitas/docs/design/simulation-principles.md`, "Simulation Design Principles" and
  "Geography, Climate, and Environment".
- [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md): appraisal.
- [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md): traffic volumes.
- [ADR-025](./ADR-025-system-ownership-and-tick-phases.md): owners, queries and phases.
- [ADR-035](./ADR-035-healthcare-demand-capacity-and-claims.md): the health model.
- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md): technologies change
  emission rates.
- [ADR-036](./ADR-036-seasonal-climate-and-water-sources.md): wind and aquifers.
- [ADR-040](./ADR-040-sanitation-and-stormwater-as-a-utility.md): wastewater.
- [ADR-038](./ADR-038-floods-and-hazards-as-seeded-events.md): flood risk.

## Notes

The exposure–response values are of the order the epidemiological literature reports; the game
uses them as configurable assumptions, not as validated predictions.

The user accepted the recommendations (2026-12-20): pollution and noise reach health through
exposure–response functions and homes through households' willingness to pay, each through the
model that owns it, and roads emit at an assumed volume per class until ADR-020 measures traffic.
No player-facing setting.
