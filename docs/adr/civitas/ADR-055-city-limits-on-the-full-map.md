# ADR-055: City Limits on the Full Map

## Status

**Accepted** - 2026-12-22

The user approved the rules as written, points marked **(play)** included.

## Background

[ADR-052](./ADR-052-a-city-of-ten-million.md) settled how a city reaches ten million residents:
every game starts on the full real-scale map, 1,420 × 1,420 tiles of 10 m, and the player adds
land to build on as the city grows. This record sets the rules for that land: where a game
starts, what the player can add and at what price, who must agree, what may cross land the city
does not own, and what a locked map costs the engine.

## Context

- Today the playable territory's `bounds` is the whole map, and `checkJurisdiction` in
  `commands.ts` refuses a building, zone or grade outside a government's bounds. Developers
  skip jurisdiction because they build on zoned land, and only the city zones.
- Measured on an almost empty 1,420² map (civitas-tests, main c6e439005): founding 3.0 s, 623 ms
  per simulated day, a worst tick of 2.3 s, a 47 MB heap, a 4.1 MB JSON save (0.08 MB binary).
  Development (311 ms, a scan for zoned lots) and traffic (305 ms) take almost all of the day;
  everything else together takes under 10 ms. Traffic now assigns only among districts with homes
  or jobs (caab6032b), and development's lot index is in progress (civitas-land-tech).
- Neighbourhoods ([ADR-050](./ADR-050-neighbourhoods-named-by-the-city.md)) already divide the
  land along water and main roads, cut into blocks of 64 tiles (640 m) where nothing divides it.
- Agreements between governments exist as transfers (`agreements.ts`). Neighbouring cities are
  simulated in aggregate (`region.ts`), without tiles of their own.

## Decision

### The start

The whole map is generated at founding and drawn from the first minute; land outside the city's
limits is shown dimmed. The city starts owning **a start area of 2 × 2 blocks (128 × 128 tiles,
1.6 km²)**, a little larger than today's 128 × 96 map, so early games feel the same. It is placed
around the end of the regional highway, where the first town begins, and snapped to the block
grid, so its edges meet the parcels beside it; the highway runs in to it across the province's
land.

### Every tile belongs to a territory

A new saved layer, `territory`, holds for every tile the index of the territory it belongs to: the
city, a neighbouring municipality's band, or the province's unincorporated land. It is chunked
like every layer (one byte a tile, so up to 255 mapped territories). The city's **limits** are the
tiles whose territory is the city.

- `checkJurisdiction` becomes one rule for every government: an actor may act on a tile whose
  territory is its own or a descendant of its own. The province keeps jurisdiction over the city,
  and the nation over everything, as today. civitas-gov changes it in `commands.ts`.
- `Territory.bounds` stays only as a hint for territories the map does not show.
- Neighbours' bands are laid at founding from each aggregate city's `position` (km from the
  centre); every other tile outside the start area is the province's.
- A purchase rewrites the bought tiles' index, and the tile change reaches the renderer like any
  layer's.

### Parcels follow the land

A **parcel** on offer is a piece of the land outside the limits, cut where the land divides
itself: water, the coast and main roads, and the 64-tile block grid where nothing else does. It
reuses the division neighbourhoods use. A parcel's water tiles within its blocks go with it, so a
riverside parcel brings its bank and the water an intake needs.

- A parcel is on offer only while it **touches the limits** along at least one tile edge.
- A parcel is at most one block, 41 ha; a parcel cut smaller by a river or avenue costs less. A
  sliver under 4 ha joins the parcel beside it.
- Parcels are derived and never saved: once bought, a parcel's tiles are written into the `territory` layer,
  so a later avenue never changes what the city owns.

### Price

A parcel's price is its land area × a price per m², with factors:

- **Price per m²**: the higher of a rural floor and the location rent at the nearest tile inside
  the limits, capitalised like a lease premium, falling with distance from the limits. Edge land
  grows dearer as the city grows, so expansion is a real use for a rich city's money.
- **Factors**: waterfront and highway frontage raise it; flood-prone ground (the flood-risk
  overlay) and steep slope lower it. Water tiles in a parcel are free.
- **Targets (play)**: the first parcel after the start costs about 6 to 12 months of a healthy
  starter city's surplus; at one million residents a block costs 1 to 3 months, more far from the
  centre. civitas-experiments owns the figures (the rural floor, the capitalisation rate, the
  distance fall-off) and checks the targets on its growth runs; they are still to be agreed, and
  the first build uses stand-ins. `parcelPrice(world, parcel)` is the one price the screen and the
  province's answer both read.

The price is paid from the city's treasury to the seller when the cession is accepted.

### Who sells, and who must agree

Every purchase is a **cession** agreement, a new kind beside `transfer`: `{ from, to, tiles,
price, months }`. Accepting it rewrites the tiles' territory and settles the price like a transfer,
in one payment or monthly. It goes through the existing `propose-agreement`,
`respond-agreement` and `terminate-agreement` commands, so the page and the agreement history
need nothing new. civitas-gov builds it.

- **Province land (play)**: the province cedes unincorporated land to anyone at or above its
  asking price, at once, with no vote and no yearly limit. A provincial chamber that votes large
  cessions is a separate step.
- **A neighbouring municipality's land (play)**: it accepts when the price is at least ten years
  of what the land brings it (its aggregate's tax per developed hectare × the hectares; nothing
  for undeveloped land), and refuses tiles in its built-up core outright.
- **Land bought joins the city completely (play)**: zoning, services and taxes there become the
  city's.
- Under consent, the parcel shows as pending until the answer; a refusal is reported with its
  reason.

### Outside the limits

The city owns nothing outside its limits, but networks must cross land it does not own:

- **Allowed outside**: roads of arterial class and above, utility lines and pipes, rail, and
  water intakes and pumps on water. Each pays a **right of way (play)** of a share of the land's
  price for the tiles it crosses.
- **Not allowed outside**: zoning, platting, buildings other than intakes, grading, and streets.
- Nothing outside the limits is ever zoned, so development never builds there.

### Per game

- **Sandbox**: the whole map is open from the start; no parcels, no prices.
- **Relaxed (play)**: limits and parcels, at half price, with province land only (no
  neighbouring municipalities).
- **Realistic (play)**: limits, full prices, and neighbouring municipalities' consent.
- **Map size** in advanced settings: 1,420 × 1,420 (default), 1,024 × 1,024, 512 × 512, and the
  classic 128 × 96, which starts fully open in every preset.

### Existing saves

The save version adds the `territory` layer. A migrated save gets every tile in the city's
territory, so its map and everything on it stay open, and it offers no parcels.

### Cost

A locked tile must cost nothing per simulated day:

- Development reads only zoned lots, and zoning needs the limits, so locked land is never
  scanned once the lot index lands.
- Traffic, utilities and education already follow roads, buildings and districts with homes or
  jobs.
- Parcels on offer are computed on demand, for the screen and for a purchase, and cached until
  the limits, the ground or a main road change. They are never computed in a tick.
- Monthly systems that touch every tile (climate, hydrology, hazards) are measured on the empty
  map before this lands; any that grow with the map's area are listed for their owners.

Budget for an empty 1,420² map with limits, once development's and traffic's fixes land:
founding under 5 s, under 5 ms per simulated day, a heap under 64 MB, and a save under 5 MB in
JSON and under 0.2 MB in the binary format. The `territory` layer adds 1 KB per 32 × 32 chunk
that differs from the province's fill, about 2 MB uncompressed for a map of mixed territories.

### Screen

civitas-ui needs:

- the `territory` layer (and its tile changes) to dim land outside the city and draw neighbours'
  bands;
- `parcelsOnOffer(world)`: each parcel's id, tiles (or outline), area, price, the seller, whether
  consent is needed, and its features (water, highway frontage, flood risk);
- `parcelAt(world, tile)` for hover;
- the `buy-land` command `{ actor, parcel }`, which proposes the cession for that parcel at its
  price and refuses with a reason (`not-on-offer`, `insufficient-funds`);
- the agreement changes, which already report a cession's proposal, answer and settlement.

## Consequences

### Positive

- Early games look and play like today's, on a map that holds ten million.
- Growth becomes a decision with a price, and a use for a rich city's surplus.
- A locked map costs nothing per day once development and traffic follow what is built.

### Negative

- A saved layer more, and a migration.
- Parcels on the offer list change when the player lays an avenue outside the limits.

### Neutral

- Neighbourhoods and parcels share one division of the land.

## Implementation Plan

1. `territory` layer, migration, founding with the start area and neighbours' bands; civitas-gov
   moves `checkJurisdiction` onto it.
2. Parcels on offer and their price, with stand-in figures.
3. Right of way for networks outside the limits.
4. Presets and the map size setting.
5. The `cession` agreement kind and simulated answers (civitas-gov); `buy-land` proposes one.
6. Measure founding, daily cost, memory and save size on 1,420², and report.

## Alternatives Considered

### Square parcels

A plain grid is easy to price and draw, but cuts across rivers and avenues and reads as a game
board rather than a city's edge.

### Limits as rectangles on the territory

The territory's `bounds` could become a list of rectangles. Bought parcels follow rivers, so the
list would grow with every purchase, and every check would walk it.

### A city-only limits layer

A layer of 1s for the city's tiles would answer "inside the city", but neighbours and the province
would still need rectangles, and jurisdiction two rules. One territory layer serves every
government with one rule.

### A transfer plus a separate cession record

Money and land could then move apart. One cession agreement moves both or neither.

### Buy any land, anywhere

Simple, but a city could jump across the map and leave its networks to cross unowned land
everywhere; touching the limits keeps the city in one piece.
