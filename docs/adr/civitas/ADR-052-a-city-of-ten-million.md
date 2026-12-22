# ADR-052: A City of Ten Million

## Status

**Accepted** - 2026-12-22

The user chose how a player reaches that size on 2026-12-22: the full real-scale map exists from
the start, and the player adds land to build on as the city grows. Its rules get a record of
their own.

## Background

The goal is one city of about ten million residents, like Buenos Aires and its suburbs, played on
a laptop. Before changing the engine, this record measures which map holds that many people,
what breaks first on the way there, and what each system needs to fit a playable budget.

## Context

### The map and the buildings

- Tiles are 10 m. The default map is 128 × 96 (1.2 km²). Real Buenos Aires is about 203 km², or
  1,420 × 1,420 tiles (2 million).
- Before [ADR-046](./ADR-046-zone-densities-cap-building-heights.md), the densest home was the
  3 × 3 apartment block with 60 residents. A filled street grid then holds about 112 residents
  per 7 × 7-tile block (15,000 to 20,000 per km²), so ten million would need about 2,100 × 2,100
  tiles and 170,000 homes.
- ADR-046's tiers add the midrise (140 residents), the highrise (4 × 4, 400) and the residential
  tower (4 × 4, 800), with office and mixed-use towers to match. Mostly highrises and some towers
  reach 60,000 to 80,000 per km² of residential land. Ten million on 203 km² needs about 49,000
  per km² overall.
- Developers start at least two buildings a day and keep starting more until they have begun a
  quarter of the market's unmet demand, stopping sooner only when the market, the networks,
  their funds or the free land run out. How fast a city reaches millions then depends on demand
  and on zoned, served land, not on a fixed daily limit.

### How the measurements were taken

- Headless, on Bun, one core of an M-series laptop, the Realistic preset, hourly ticks. Each
  system's phase handlers are timed through the simulation's `around` hook.
- Empty maps were founded with the default scenario. Cities were laid as a street grid with
  `layoutGridCity` (with the treasury topped up so every road is paid for), grown for 30 days,
  then filled directly: every zoned footprint received its zone's type, fully occupied and
  served, and the census was scaled to match.
- The snapshots are reused by every session that profiles a system, so before and after numbers
  compare: 7,000, 100,000 and 1.1 million residents from apartments, and 4 million from towers.

### Empty maps

| Map           | Founding | ms per simulated day | Worst tick | Save   |
| ------------- | -------- | -------------------- | ---------- | ------ |
| 256 × 192     | 0.2 s    | 4                    | 9 ms       | 0.2 MB |
| 512 × 384     | 1.4 s    | 14                   | 29 ms      | 0.5 MB |
| 1,024 × 768   | 10.3 s   | 69                   | 158 ms     | 1.7 MB |
| 1,420 × 1,420 | 37–39 s  | 144–259              | 238–936 ms | 4.1 MB |

Development takes almost all of an empty map's day (142 ms at 1,420²): it scans every tile for
zoned, vacant lots, zoned or not. Founding grows faster than the map.

### Built cities

Per simulated day, on 1,000 × 1,000, after the first day following a restore:

| System                     | 100,000 (3,149 buildings)   | 1.1 M (27,785 buildings)                    | 4 M from towers (7,970 buildings)     |
| -------------------------- | --------------------------- | ------------------------------------------- | ------------------------------------- |
| Traffic                    | 0.005 s (1.5 ms worst hour) | 0.12 s (22 ms worst hour, 60 ms week start) | 0.09 s on 3 M tall (12 ms worst hour) |
| Utilities                  | 0.11 s                      | 1.05 s                                      | 0.7 s                                 |
| Education                  | 0.012 s                     | 1.1 s                                       | 3.7 s                                 |
| Development                | 0.03 s                      | 0.2 s                                       | 0.3 s                                 |
| Others                     | under 0.01 s                | under 0.03 s                                | under 0.02 s                          |
| First tick after a restore | 0.23 s                      | 12 s                                        | 12 s                                  |
| Save (JSON)                | 3.1 MB                      | 25 MB                                       | 20.5 MB                               |
| Memory                     | n/a                         | about 0.9 GB                                | n/a                                   |

- Cost follows buildings and road segments, not residents, except in education.
- Utilities rarely solve their flow again: after the first tick, each network re-solved its
  components once or not at all in three to six days, at about 9 ms a solve. Their cost is the
  graph build on each load and after each line change (quadratic: 60 times slower for a city ten
  times larger), and the hourly loop over every building.
- Laying 19,374 road segments through commands took 167 s, about 9 ms each, because the road
  network is traced again across the whole map after every road tile changes.
- A 25 MB save gzips to 1.29 MB in 38 ms and reads back in 11 ms. It is far over
  `localStorage`'s 5 to 10 MB quota uncompressed.

## Decision

### Real scale, with tall buildings

The map stays at 10 m a tile, up to 1,420 × 1,420, and ten million comes from the tall tiers of
ADR-046. A coarser tile would cut only the costs that follow tiles, while the dominant ones follow
buildings and segments, and it would change every footprint, road width, per-tile constant and
save. At tall densities, ten million on 1,420² is about 20,000 to 25,000 buildings and 40,000 road
segments, the same order as the 1.1-million test city.

### The budget

- At 4× speed, a simulated day lasts 1.5 s of real time. The engine spends at most 1 s on it at
  one million residents, all systems together, with no tick over 100 ms, so play never stutters.
- At ten million, the game stays playable on a laptop at 1× and 2×.
- Every system is measured against the shared snapshots before and after a change.

### What breaks first, and who fixes it

In order of how soon each one stops play:

1. **Traffic assignment**, at about one million: it took 36 s a day, in a weekly tick of 7.5
   minutes. Assignment by junction, spread over the week's hours
   ([ADR-056](./ADR-056-traffic-and-travel-times-for-large-cities.md)), brings it to 0.12 s a day
   with no hour over 25 ms. Owned by civitas-transport.
2. **Save size**, at about 300,000 residents with `localStorage`. Saves become a short header
   naming the engine and save version, then gzipped JSON, encoded in the worker and stored as
   bytes in IndexedDB. Old JSON saves still load. The engine side is civitas-tests'; storage is
   civitas-ui's.
3. **Utility graph builds and the hourly building loop**, at about one million: 12 s on every
   load, then about 1 s a day. Target: under 100 ms for a graph build at one million, and under
   100 ms a day. Loading now builds the graphs and solves every component once, a graph builds
   in one pass, and a component keeps its solve until its inputs change: at one million a day
   takes about 0.4 s with no hour over 90 ms, at ten million about 0.9 s with the hour after a
   line edit about 200 ms. That hour is accepted: it happens only at ten million, only when a
   line changes, and in the worker. If it ever needs to fall under 100 ms, the line graph and its
   components can be patched on the edited lines instead of rebuilt. Owned by civitas-transport.
4. **Education**, which grows with residents: 1.1 s a day at one million and 3.7 s at four
   million. Owned by civitas-services.
5. **Development's whole-map scan and founding**: an index of zoned, vacant lots, kept up to
   date as zones and buildings change, for 10 to 20 ms a day at 1,420²; and road tracing that
   touches only the changed tiles, so a road costs the same in any city. Owned by
   civitas-land-tech, civitas-experiments and civitas-transport.

None of these fixes changes a result on its own, except as each owner documents; the snapshots
and the fingerprinted canonical runs show whether one did.

### Saves need no custom binary format

Gzipped JSON is a twentieth of the size and costs under 50 ms each way at one million. A
columnar format (typed arrays for buildings and segments) would shrink saves further, but it
changes every system's stored state; it waits until a save at ten million misses the budget.

### How the player reaches that size

Every game starts on the full real-scale map, and the player adds land to build on as the city
grows. The map's bounds never change, so layers, indexes, saves and the renderer keep one size
for the whole game, and the land still to add sets how fast a city can spread. Every new game
pays for an almost empty 1,420² map from its first day, so that map's cost per simulated day,
its memory and its save size sit inside the budget.

Two other ways were considered:

- **Choose the map at creation.** The player picks small, medium, large or real scale when
  founding. Simple and predictable, but a small-map city can never become a metropolis without
  starting over.
- **Grow the map by annexing land.** A game starts on a small map whose bounds widen as it
  annexes neighbouring land. It keeps early games light, but every layer, index and save must
  handle bounds that change, and the renderer a map that grows: the largest change of the three.

The growth rate matters as much as the map. Development already starts projects in proportion
to unmet demand, so the pace of growth comes from how much land the player zones and serves;
a map with land still to unlock sets that pace directly.

## Consequences

- Positive: ten million fits a real map at real scale, with a measured order for the work.
- Positive: every session profiles against the same cities, with comparable numbers.
- Negative: until traffic, utilities and education meet the budget, a city past a few hundred
  thousand residents runs slower than real time at 4×.
- Neutral: save files change format; older games keep loading.

## References

- [ADR-046: Zone densities cap building heights](./ADR-046-zone-densities-cap-building-heights.md)
- [ADR-047: Land value from what is nearby](./ADR-047-land-value-from-what-is-nearby.md)
- [ADR-023: Utility networks of their own](./ADR-023-utility-networks-of-their-own.md)
