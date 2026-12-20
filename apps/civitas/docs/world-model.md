# World model

What a world is made of, as `types.ts` declares it. A `WorldState` is plain JSON: the save
file, the snapshot the page starts from, and what a test asserts on.

## Territories, governments and powers

Three separate ideas describe who rules what:

- **A territory is a place.** `Territory { id, kind, name, parent, bounds? }` forms a tree from
  the world down. `kind` is a free label (`country`, `province`, `autonomous-city`,
  `metropolitan-area`, `municipality`…), so each country defines its own levels. `bounds` marks
  the territory the map represents tile by tile.
- **A government is an actor with authority over one territory.**
  `Government { id, name, jurisdiction, powers, account, taxRates, members? }`. The player's
  government and the simulated ones share this shape and issue the same commands.
- **A power is a responsibility a command requires**: `taxation`, `urban-planning`,
  `transportation`, `infrastructure`, `education`, `healthcare`, `public-spending`,
  `foreign-policy`, `regulation`, `policing`, `ports`, `commuter-rail`. Which government holds
  which power is constitutional data in the scenario, so a federal capital, a province or a
  unitary city differ by their lists.
- **A joint authority is a government with `members`**: the governments that exercise its
  powers together. It has its own territory, account and powers, and its members keep theirs.

A command passes only when its actor holds the power, every tile lies inside the actor's
jurisdiction's `bounds`, and its account covers the cost. Jurisdiction decides who may act and
who pays; physical flows (roads, electricity, water) cross territory lines freely.

## The Argentina scenario

`ARGENTINA` in `scenario.ts` is the default:

| Territory                                | Kind                | Parent    | Government                                        |
| ---------------------------------------- | ------------------- | --------- | ------------------------------------------------- |
| World                                    | `world`             | —         | —                                                 |
| Argentina                                | `country`           | World     | Gobierno Nacional (funder)                        |
| Provincia de Buenos Aires                | `province`          | Argentina | Gobierno de la Provincia de Buenos Aires          |
| Ciudad Autónoma de Buenos Aires (mapped) | `autonomous-city`   | Argentina | Gobierno de la Ciudad de Buenos Aires (player)    |
| Área Metropolitana de Buenos Aires       | `metropolitan-area` | Argentina | Autoridad Metropolitana de Transporte Ferroviario |

Their powers:

| Government                     | Powers                                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Gobierno Nacional              | taxation, foreign policy, regulation, infrastructure, public spending, policing, ports                       |
| Provincia de Buenos Aires      | taxation, urban planning, transportation, infrastructure, education, healthcare, public spending, regulation |
| Ciudad de Buenos Aires         | taxation, urban planning, transportation, infrastructure, education, healthcare, public spending, regulation |
| Autoridad Metropolitana (rail) | commuter rail; a joint authority whose members are the city (`g-ar-caba`) and the province (`g-ar-ba`)       |

The capital is a sibling of the province, both children of the nation: an autonomous federal
city with provincial-level powers. The nation keeps policing and ports. Commuter rail across the
metropolitan area belongs to the joint authority, so the player shares it with the province.
The map covers the capital, the player governs it, and the national treasury funds its founding
grant. No command uses `commuter-rail` yet; it marks where metropolitan rail will be decided once
rail exists.

A scenario names exactly one `playable` territory, one `player` government and one `funder`.

## Accounts

`Account { id, name, balance, unbounded }`. Every government has one (`a-<government id>`), and
the playable city adds three economic actors:

| Account         | Id             | Role                                                      |
| --------------- | -------------- | --------------------------------------------------------- |
| Municipality    | `a-g-ar-caba`  | the player's treasury: taxes, utility bills, public works |
| Households      | `a-households` | residents: wages in; rent, taxes, bills and spending out  |
| Businesses      | `a-businesses` | developers and firms: own private buildings, pay wages    |
| External market | `a-external`   | the rest of the world's economy (unbounded)               |

`world.data.city` names these four. Unbounded accounts (the external market and the funder's
treasury) may go negative; every other balance stays at or above zero. Money moves only through
`world.transfer`, so the sum of all balances changes only at unbounded accounts.

The founding moves 400,000 from the national treasury to the municipality and 600,000 from the
external market to the developers.

## Buildings

A `Building` is one physical structure:

- **`type`**: an id in `BUILDING_TYPES` (`catalog.ts`), which fixes its footprint, costs,
  construction time, upkeep, builder and capabilities.
- **`x`, `y`, `width`, `height`**: the footprint, anchored at its north-west tile. No two
  footprints share a tile, and none covers water or a road.
- **`owner`**: the account that paid for it and pays its wages, upkeep and utility bills.
- **`status`**: `construction` until `completesAt`, then `operating`.
- **`network`**, **`connected`**: the road component beside it, and whether that component
  reaches the regional highway.
- **`service`**: the share of its electricity and water demand being met.
- **`residents`**, **`workers`**: set daily by the census. A home's residents fill its
  dwellings, and each occupied dwelling is one household that pays rent by its floor area.

Building types come in two kinds. `zone` types (houses, apartments, shops, offices, mixed-use,
workshops, factories) are raised by private developers on matching zoned land. `government`
types (schools, clinics, generators, solar farms, water pumps, parks) are placed by a
government holding the power their category needs, and open at once.

`ExternalConnection`s mark where the city meets outside infrastructure: the regional highway's
first tile carries the road, electricity and water links.

## Population

`population` maps a territory id to its `Demographics { cohorts }`: one count per age band in
`AGE_BANDS` (`demography.ts`). Today the playable territory is the one with cohorts. People
are counts, so a city of a million costs the same to simulate as a city of a hundred.

## Layers and chunked storage

Five tile layers cover the map, one byte per tile:

| Layer        | Codes                                                      |
| ------------ | ---------------------------------------------------------- |
| `terrain`    | grass 0, water 1, sand 2                                   |
| `elevation`  | 0–255, normalised height from the terrain generator        |
| `vegetation` | none 0, trees 1; anything built clears it                  |
| `zoning`     | none 0, residential 1, commercial 2, industrial 3, mixed 4 |
| `transport`  | none 0, street 1, highway 2                                |

A `TileLayer` (`layer.ts`) stores its grid as 32 × 32 chunks of `Uint8Array`, allocated on the
first write of a value other than the layer's fill. A mostly empty layer such as `transport`
holds a handful of chunks. Saved, a layer is `{ width, height, chunkSize, fill, chunks }`, each
chunk base64-encoded under its `cx:cy` key in sorted order.

## Generated terrain

`generateTerrain` (`terrain.ts`) draws from the world seed's `terrain` stream: layered value
noise for elevation, a 2–4 tile river meandering north to south in the east, lakes in the
lowest land east of the first third (at most 4% of the map), sand banks beside water, and
forest on 15% of the land. A corridor along the highway row, across the west 40%, stays open
grass for the first town. The regional highway then runs 25% of the width in from the west.

## Saves and versions

`WorldState.version` is 2. `World.fromJSON` passes every save through `migrateState`
(`world.ts`), which brings an older shape up to the current one before anything reads it. A
version 1 save charged every resident a flat rent (`prices.rent`) and a flat consumption
(`prices.consumption`). The migration takes the default `rentPerSquareMeter`, since a
per-resident rent has no per-m² equivalent, drops the consumption price, since households now
spend from their income, and keeps every other price.

## Default world

`DEFAULT_CONFIG` (`world.ts`): seed `civitas`, a 128 × 96 map of 10 m tiles (1.28 km × 0.96 km),
one-hour ticks, 600 kW and 200 m³ a day of regional imports, 120 regional jobs and an export
market for 400 industrial jobs.
