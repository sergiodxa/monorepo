# ADR-036: A Seasonal Climate and Lumped Water Sources

## Status

**Implemented** - 2026-12-22

## Background

The geography principle asks for rivers, lakes, oceans and groundwater, rainfall and climate, and
for geography to affect energy production, water availability and urban development. Today the
map has terrain, elevation in 2 m steps ([ADR-009](./ADR-009-one-byte-elevation-in-two-metre-steps.md))
and forest, and water comes from two places: a regional import of 200 m³ a day and `waterPump`s
that produce a flat 150 m³ a day anywhere beside water. Nothing about the weather, the season or
the source changes how much water or solar power the city gets, so every place and every year is
equally suitable.

national-infrastructure.md §12 asks to track water supply, demand, storage, drought and
geography, and §10 asks for renewables that depend on resource profiles.

## Context

- **The map is small and the sources are large.** The default map is 1.28 km × 0.96 km. The
  Río de la Plata, the aquifers under Buenos Aires and the weather are all far larger than it, so
  most of what drives them comes from outside the map and enters as scenario data.
- **A save holds authoritative state only.** A drawn month of weather is authoritative (it was
  drawn from a random stream and cannot be recomputed without replaying it); an aquifer's
  storage is a stock; a water table height derived from storage is not.
- **Layers are one byte per tile** (ADR-002). A water table in metres below ground, a stored
  volume or a concentration does not fit a byte at useful resolution, and a per-tile water table
  would need a full-grid update every month, which the performance principle forbids.
- **Buenos Aires' own history is a good test case.** The city pumped its aquifers until the
  water table fell into depression cones, switched to treated river water, and then watched the
  water table rise into basements, fed by leaking mains and septic tanks while pumping stopped.
  The model should be able to produce that sequence from its mechanisms alone.

## Decision

### A climate profile per scenario

A scenario carries `climate`: twelve monthly normals, each with

| Field               | Unit       | Meaning                                           |
| ------------------- | ---------- | ------------------------------------------------- |
| `temperature`       | °C         | mean daily temperature                            |
| `temperatureRange`  | °C         | mean daily maximum minus minimum                  |
| `rainfall`          | mm         | mean monthly total                                |
| `rainDays`          | days       | days with at least 1 mm                           |
| `rainfallVariation` | —          | coefficient of variation of the monthly total     |
| `irradiance`        | kWh/m²/day | mean global horizontal irradiance                 |
| `windSpeed`         | m/s        | mean wind speed at 10 m, which dispersion reads   |
| `windFrom`          | degrees    | prevailing wind direction, which dispersion reads |

plus storm statistics that [ADR-038](./ADR-038-floods-and-hazards-as-seeded-events.md)
reads (intensity–duration–frequency of rain, surge levels).

### Weather is drawn monthly from a `climate` stream

A new `climate` system runs on the first minute of each month. It draws the month's **weather**
from the `climate` random stream: total rainfall from a lognormal distribution with the normal's
mean and variation, temperature as the normal plus a drawn anomaly (with a documented month-to-
month persistence, so warm or dry spells last), and irradiance scaled down by the share of rain
days above normal. It stores the month's weather in `WorldState.weather` and pushes a `weather`
change. A drought is then a run of dry draws, never a scripted event.

A scenario may add a **trend** per decade to temperature and rainfall. The default trend is zero;
a non-zero trend is a scenario setting an experiment can vary, not an assumption the engine makes.

### Weather reaches other systems through named channels only

| Channel                 | Mechanism                                                                                                                                                                           | Owner reading it |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Solar production        | a solar farm's capability becomes peak kW; its average output is peak × irradiance ÷ (24 h × 1 kW/m²) × `SOLAR_PERFORMANCE_RATIO` (0.8), about 15% of peak over a Buenos Aires year | `utilities`      |
| Cooling demand          | cooling degree-days above `COOLING_BASE_TEMPERATURE` (24 °C) × kW per degree-day per m² of floor area, for types with a `cooling` capability                                        | `utilities`      |
| Household water demand  | outdoor and cooling use: m³ per resident per °C above `WATER_DEMAND_BASE_TEMPERATURE`                                                                                               | `utilities`      |
| Recharge and river flow | this month's rainfall, below                                                                                                                                                        | `hydrology`      |
| Runoff and floods       | storm draws, [ADR-038](./ADR-038-floods-and-hazards-as-seeded-events.md)                                                                                                            | `hazards`        |
| Heat exposure           | days above the heat-wave threshold, [ADR-038](./ADR-038-floods-and-hazards-as-seeded-events.md)                                                                                     | `hazards`        |

Heating is left out until a gas or heat network exists; Buenos Aires heats mostly with gas, so
counting it as electricity would overstate winter load.

### Groundwater as lumped aquifers

`WorldState.aquifers` holds one record per aquifer body under the map:

```ts
interface Aquifer {
	id: string;
	name: string;
	kind: "unconfined" | "confined";
	/** Tiles the aquifer underlies, as rectangles; the default covers the whole map. */
	extent: Rect[];
	/** Metres above sea level of its base and of its top (the ground, when unconfined). */
	base: number;
	top: number;
	/** Share of its volume that drains as water when the water table falls. */
	specificYield: number;
	/** Stored water, m³: the stock. */
	storage: number;
	/** Nitrate in the stored water, kg: the stock ADR-040 leaches into. */
	nitrate: number;
	/** The aquifer below this one and the leakage coefficient between them, m³/day per m of head. */
	leaksTo?: { aquifer: string; conductance: number };
	/** m³/day entering from beyond the map, which regional pumping can lower. */
	boundaryInflow: number;
	/** Head, m above sea level, of the water body it drains to, and its outflow conductance. */
	drainsTo: { level: number; conductance: number };
}
```

The **head** (water table height) is derived: `base + storage ÷ (area × specificYield)`, and so
is depth to water under any tile (`elevation − head`). Each month the new `hydrology` system
updates every aquifer as a bucket:

```text
recharge  = rainfall × permeable area × infiltration share of each soil class
          + mains leakage (share of water delivered) + on-site sanitation return
leakage   = conductance × (head − lower aquifer's head)
outflow   = conductance × (head − drainsTo.level), toward the river or estuary
storage  += (recharge + boundaryInflow − abstraction − leakage − outflow) × days
```

Abstraction is the wells' metered draw. Permeable area is counted incrementally: `addBuilding`,
`removeBuilding` and road writes adjust a per-aquifer sealed-tile counter, so the system never
scans tiles. Soil infiltration shares come from [ADR-037](./ADR-037-soil-layer-and-finite-resource-deposits.md).

### Water sources: wells, river intakes and estuary intakes

The `waterPump` splits by source, each a building type with a `waterSource` capability:

- **A well** draws from the aquifer under its footprint, up to its pump capacity. Its electricity
  demand per m³ rises with the lift (`elevation − head`) at a documented pump efficiency, so a
  falling water table costs power. When the head falls below the well's screen depth, its yield
  falls to what the aquifer still delivers there, and the shortfall carries the cause
  `aquifer-depleted`. Water from the unconfined aquifer carries its nitrate concentration.
- **A river intake** draws from the river, up to the share of this month's flow that the
  environmental-flow rule leaves to abstraction, a policy under
  [ADR-030](./ADR-030-policies-and-laws-as-data.md) with a scenario default. River flow is
  `catchment area × rainfall × runoff share + base flow`, in scenario data, since the catchment
  lies beyond the map. A dry month lowers it; a shortfall carries `river-low`.
- **An estuary intake** draws from the sea with no quantity limit; its raw water carries the
  coastal water quality that [ADR-040](./ADR-040-sanitation-and-stormwater-as-a-utility.md)
  tracks, so its treatment costs more as the coast is polluted.

Raw water is potable only after treatment ([ADR-040](./ADR-040-sanitation-and-stormwater-as-a-utility.md)
adds treatment plants); until treatment lands, every source counts as treated, as today.

### Default Buenos Aires values (illustrative, to calibrate)

Approximate monthly normals for central Buenos Aires:

| Month | °C   | Rain mm | Irradiance kWh/m²/day |
| ----- | ---- | ------- | --------------------- |
| Jan   | 24.8 | 121     | 6.9                   |
| Feb   | 23.6 | 123     | 6.1                   |
| Mar   | 21.9 | 141     | 5.0                   |
| Apr   | 18.1 | 128     | 3.7                   |
| May   | 14.9 | 92      | 2.7                   |
| Jun   | 12.0 | 64      | 2.2                   |
| Jul   | 11.2 | 70      | 2.4                   |
| Aug   | 12.6 | 70      | 3.2                   |
| Sep   | 14.6 | 72      | 4.3                   |
| Oct   | 17.8 | 125     | 5.4                   |
| Nov   | 20.7 | 114     | 6.4                   |
| Dec   | 23.3 | 120     | 6.9                   |

About 1,260 mm a year, rainfall variation 0.6, prevailing winds from the north-east and east at
about 4 m/s, with the south-west pampero in winter.

Two aquifers underlie the whole map:

| Aquifer  | Kind       | Top / base (m above sea) | Specific yield | Notes                                                           |
| -------- | ---------- | ------------------------ | -------------- | --------------------------------------------------------------- |
| Pampeano | unconfined | ground / −15             | 0.07           | water table about 8 m below the plateau; leaks into the Puelche |
| Puelche  | confined   | −30 / −55                | 0.15           | sands of good quality, recharged by leakage from the Pampeano   |

Infiltration of about 12% of rainfall on permeable ground recharges the Pampeano with roughly
150 mm a year, or 500 m³ a day over the whole map before any sealing: a handful of wells is
sustainable, a city's worth is not. Mains leakage defaults to 25% of water delivered, which is
how a city that stops pumping sees its water table rise.

The generated river has a catchment of 30 km² beyond the map, a 0.15 runoff share and a base
flow of 3,000 m³ a day; abstraction may take 30% of a month's flow. The estuary is unlimited.

### Saves

One save version adds `config.climate` (the scenario's profile, written at founding),
`weather` (drawn from the founding month onward), `aquifers` and the `climate` and `hydrology`
random streams. A migrated save gets the default scenario's climate and aquifers at full
storage, draws its current month's weather on the next month start, and turns every
`waterPump` into a river or estuary intake by what its waterside tile touches, at today's
150 m³ a day, so supply stays the same until a dry month or a drawn-down aquifer changes it.
The solar farm's peak capacity is set so that its mean over a normal year equals today's flat
output: winter months produce less and summer months more, and the year's total stays.

### Performance

`climate` and `hydrology` run monthly, in O(aquifers + water sources). Sealed area is a counter
kept by the `World` write methods; no system scans tiles. Depth to water under a tile is
computed on demand from the aquifer's head.

### The renderer

- A **climate panel**: this month's weather against the normal, and twelve months of rainfall and
  temperature as a chart.
- A **groundwater overlay**: depth to water as a sequential tint over each aquifer's extent
  (computed per tile from elevation and the head on the page, from one `aquifer` change), wells
  as markers with their yield and lift, and the aquifer's storage trend in the inspector.
- **River and intake labels**: this month's flow, abstraction and the share left in the river.

## Consequences

### Positive

- **Places and years differ**: a dry year lowers river intakes, a sealed city recharges less, a
  sunny month makes more solar power, and a falling water table makes pumping cost more.
- **History can repeat by mechanism**: over-pumping, a switch to river water and a rising water
  table follow from storage, abstraction, leakage and sanitation return.
- **Cheap**: a dozen numbers a month, with no tile scans.

### Negative

- **No local depression cones**: a lumped aquifer has one head, so a well field lowers the
  water table everywhere under the map at once.
- **Weather has no days**: a month is one draw; storms are separate draws in the hazard system.
- **Solar and cooling change** for every saved world on the first migrated month, since today's
  flat solar output is a yearly average.

### Neutral

- **Climate trends are opt-in**, so experiments can compare a stationary and a warming climate
  under the same seed.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Climate profile and weather draws.** New `climate.ts` (profile type, Buenos Aires normals,
   `drawWeather(profile, month, random, previous)`) and `climate.test.ts`: draws are
   reproducible from a seed, long-run means match the normals within tolerance, persistence
   produces runs of dry months. _New files only; can start now._
2. **Climate in state.** `types.ts` (`weather`, `config.climate`), `world.ts` (migration),
   `systems/climate.ts` registered first in `SYSTEMS`, `changes.ts` (`weather`); tests that a
   restored save draws the same next month. _Save version: after civitas-tests' money and
   history versions._
3. **Weather channels in utilities.** Solar output by irradiance, cooling by degree-days, water
   demand by temperature, each a named constant; tests on a summer and a winter month.
   _Collides with civitas-tests' integer money (utilities' meter and prices) and with ADR-016's
   `capabilitiesOf` refactor: after both._
4. **Aquifers and the `hydrology` system.** New `hydrology.ts` (bucket update as a pure function)
   with tests that a steady state balances recharge and outflow, that pumping lowers head and
   that stopping it lets the head recover; then state, migration and the sealed-area counter in
   `world.ts`. _The counter touches `addBuilding` and road writes, which ADR-015's parcel step
   also touches: coordinate order with civitas-land-tech._
5. **Water sources.** Split `waterPump` into well, river intake and estuary intake; lift-based
   pump energy; shortfall causes `aquifer-depleted` and `river-low` through civitas-tests'
   diagnostics. _After diagnostics._
6. **Renderer**: climate panel, groundwater overlay and intake labels, for civitas-ui.

## Alternatives Considered

### A fixed climate: monthly normals with no draws

- **For**: simplest; every year identical, so experiments compare policies with no weather noise.
- **Against**: no droughts, no wet years and no storms, so reserve capacity and storage never
  matter. Experiments can already remove noise by fixing the seed.

### A daily weather generator

- **For**: storms, heat waves and dry spells fall out of one model.
- **Against**: 30 draws a month for effects that the monthly systems read once; storms are drawn
  separately at the hazard system's resolution instead.

### A per-tile water table layer with lateral flow

- **For**: local depression cones around well fields, and a water table that follows the ground.
- **Against**: a byte cannot hold a head at useful resolution, and a monthly lateral-flow solve
  over every tile is the full scan the performance principle forbids. At the default map's
  1.28 km, one head per aquifer loses little.

### Aquifer cells at chunk resolution (32 × 32 tiles)

- **For**: local cones at a 320 m scale, with lateral flow between a few dozen cells.
- **Against**: more state and a small linear solve per month, with little gain on a city map.
  The lumped record can split into cells later without changing what wells and recharge read.

**Recommendation**: monthly drawn weather around scenario normals, with an optional trend, and
one lumped bucket per aquifer, splitting into chunk cells when a country-scale map needs it.

## References

- `apps/civitas/docs/design/simulation-principles.md`, "Geography, Climate, and Environment".
- `apps/civitas/docs/design/national-infrastructure.md` §10 and §12.
- [ADR-005](./ADR-005-utilities-along-road-components.md): utilities along road components.
- [ADR-009](./ADR-009-one-byte-elevation-in-two-metre-steps.md): elevation.
- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md): pump efficiency as a technology.
- [ADR-030](./ADR-030-policies-and-laws-as-data.md): the environmental-flow rule as a policy.

## Notes

The Buenos Aires values are approximate normals and literature magnitudes chosen to give the
right behaviour, not a calibrated hydrogeological model; each is a named, configurable value.

The user accepted the recommendations (2026-12-20): weather is drawn each month around the
scenario's normals, and each aquifer is one lumped stock, split into cells only when a
country-scale map needs it. Two per-game settings, chosen when a game starts:

- **Weather variability**: normal (default, drawn around the normals) or steady (every year at
  the normals).
- **Climate trend**: none (default) or warming, at the scenario's trend per decade.
