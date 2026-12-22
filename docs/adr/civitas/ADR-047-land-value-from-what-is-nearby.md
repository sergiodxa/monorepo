# ADR-047: Land Value from What Is Nearby

## Status

**Accepted** - 2026-12-22

## Background

Land value today is only the commute: a home's location premium is what its household saves
in car costs and time against the district with the costliest commute to the city's jobs. In
the starter cities every district sits within a kilometre of every job, so the premium rounds
to zero everywhere, all through year 10. Nothing is worth more in the centre, skyscrapers
(which need a premium, [ADR-046](./ADR-046-zone-densities-cap-building-heights.md)) never
come, and lease income ignores location.

The user set how land should respond to its surroundings: industry and highways (for their
noise) lower it, parks and public transit raise it, "and so on, as it makes sense". Targets:

- A visible gradient by a few thousand residents.
- The first towers in the centre of a well-run city at about 100,000 to 300,000 residents.

## Context

- Tiles are 10 m. Maps reach 1,400 × 1,400 tiles, about 2 million.
- Districts are transport chunks, and travel skims are district to district.
- Air pollution and noise will come from civitas-geo's emissions. They have not landed yet.
- Land value feeds the lease premium (the residual value), the tender reserve, tall types'
  land-value bar, and in time rents and taxes.

## Decision

### Value is base access times what is nearby

For each use (homes, commerce, industry; mixed use averages homes and commerce), a place's
monthly location rent is:

```text
value = base × (1 + raise) × (1 − lower)
```

- **Base** comes from access to jobs and shops, `A = Σ jobs × e^(−minutes / 15)` over districts,
  from the travel skims. It is turned into a share added to the city's rent level:
  `base = 0.05 × (A / 1,000)^0.35`. The power below one keeps a city of ten million from pricing
  land thousands of times above a town's. A place's value still grows with the city around it,
  so a centre appears in a town of a few thousand and deepens as the city grows.
- **Raise** and **lower** each saturate separately:
  - `raise = 1 − e^(−Σ raises)`, at most +100%;
  - `lower = 0.7 × (1 − e^(−Σ lowers / 0.7))`, at most −70%.

  Because one multiplies and the other divides, a park beside a factory still leaves the place
  worse than the park alone. No mix reaches zero or doubles more than once.

Base alone, for a well-run city with about 0.45 jobs per resident. Rent is 9 a month per m² of
floor. Land is priced at twelve months of premium over a 6% discount rate, for one m² of floor
per m² of land. Amenities and nuisances move these figures up to double, or down by as much as
70%.

| Residents  | Jobs within reach, centre / edge | Base share, centre / edge | Land per m², centre / edge |
| ---------- | -------------------------------: | ------------------------: | -------------------------: |
| 1,000      |                        430 / 400 |               3.7% / 3.6% |                    67 / 65 |
| 10,000     |                    4,000 / 3,000 |               8.1% / 7.3% |                  146 / 131 |
| 100,000    |                  30,000 / 12,000 |             16.5% / 12.0% |                  297 / 216 |
| 1 million  |                 200,000 / 50,000 |             32.0% / 19.7% |                  576 / 355 |
| 10 million |               1,200,000 / 50,000 |             60.0% / 19.7% |                1,071 / 355 |

A city of ten million has a centre worth about sixteen times a small town's. Its edge stays
close to a mid-sized city's, because a 15-minute decay reaches only the jobs nearby.

### Effects

Each effect fades linearly to zero at its reach. Sizes are the share added to or taken from
`raise` or `lower` at the source itself.

| Source                                  | Homes | Commerce | Industry | Reach          |
| --------------------------------------- | ----: | -------: | -------: | -------------- |
| Park                                    |  +15% |      +5% |        0 | 300 m          |
| Bus or tram stop                        |   +8% |     +10% |      +3% | 400 m          |
| Rail or metro station                   |  +20% |     +25% |      +5% | 800 m          |
| School or clinic with room              |   +8% |        0 |        0 | 800 m          |
| River or sea edge                       |  +12% |      +8% |        0 | 150 m          |
| Busy street (by traffic flow)           |   −5% |     +10% |        0 | 30 m           |
| Highway: noise                          |  −15% |      −3% |        0 | 200 m          |
| Highway: access                         |     0 |      +5% |     +15% | 1 km           |
| Workshop or factory: noise              |  −12% |      −3% |        0 | 150 m          |
| Workshop or factory: air (by emissions) |  −10% |      −3% |        0 | 400 m          |
| Power plant: noise                      |  −10% |      −5% |        0 | 200 m          |
| Power plant: air (by fuel)              |  −20% |      −8% |        0 | 600 m          |
| Landfill or sewage works                |  −30% |     −15% |      −5% | 500 m          |
| Flooded in the last ten years           |  −20% |     −15% |     −10% | the tile, 20 m |
| Potholed or broken road (by condition)  |   −5% |      −5% |      −5% | 30 m           |
| Abandoned building                      |   −8% |      −5% |        0 | 100 m          |

A quiet street needs no row of its own. Homes on a quiet street lose nothing to the busy-street
row and gain nothing extra, so they are worth more than homes on a busy one.

Air effects scale with how much a source emits. A workshop or factory uses its type's emission
intensity, and a power plant its fuel, so solar, wind and hydro plants carry noise only. Clean
industry therefore hurts less in the stand-in already.

The table is content: a `landValue` list in the pack, with source kind, use sizes and reach. A
pack can tune or add an effect, such as crime once crime exists, without changing the engine.

One source per effect. Industry, power plants and highways use the stand-in sizes above until
civitas-geo's emissions land. Then noise and air come from those emission fields, and the
stand-in rows for noise and air go. The stand-in keeps noise and air apart, as the fields do,
so that switch moves existing cities' values little. If it moves them noticeably, the release
note says so.

### Stored coarse, updated where things change

- Raises and lowers are kept per use on a 40 m grid (4 × 4 tiles). That is about 120,000 cells
  on the largest map, about 3 MB, and runtime only: they are rebuilt from the world on load.
- A source added or removed stamps or unstamps only the cells within its reach. A road whose
  condition or flow moves to a new band restamps its own reach. The bands are the same ones
  travel times use.
- Base access is recomputed when the skims rebuild, at district grain.

### What reads it

- The lease premium and the tender reserve: the residual value at the place's location rent.
- Tall types' `minLocationRent`, recalibrated so the centre clears the skyscraper bar at about
  100,000 to 300,000 residents in a well-run city.
- Tall types' bar: a premium of about 110 a month per home on the skyscraper tier. The base
  reaches about 90 to 120 per home in a centre of 100,000 to 300,000 residents, before parks,
  transit and the rest.
- Rents and who can afford them come next, in a step of their own agreed with
  civitas-experiments. Rents follow land value, so poorer households are priced out gradually,
  and the player can respond with zoning, transit and policy. Property tax follows later.

### What the player sees

- A `land-value` overlay per use, from the grid.
- For any tile, `landValueAt(world, point, use)` returns
  `{ base, raise, lower, value, effects: [{ kind, source?, amount }] }`. The effects are listed
  by size, so Why? can name what raises and what lowers a place.

## Consequences

- Lease income rises in the centre and falls beside nuisances. civitas-experiments reruns its
  growth and income curves before this lands.
- Developers prefer good places for tall types, while low types still go anywhere the zone
  allows.
- The grid adds a little memory and a stamp per change. No step scans the whole map once the
  grid has been built on load.
