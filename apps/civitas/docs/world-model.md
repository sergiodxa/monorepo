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
  `Government { id, name, jurisdiction, powers, account, taxRates, levies, policies, members? }`. The player's
  government and the simulated ones share this shape and issue the same commands.
- **A power is a responsibility a command requires**: `taxation`, `urban-planning`,
  `transportation`, `infrastructure`, `education`, `healthcare`, `public-spending`,
  `foreign-policy`, `regulation`, `policing`, `ports`, `commuter-rail`. Which government holds
  which power is constitutional data in the scenario, so a federal capital, a province or a
  unitary city differ by their lists.
- **A joint authority is a government with `members`**: the governments that exercise its
  powers together. It has its own territory, account and powers, and its members keep theirs.

A command passes only when its actor holds the power, every tile lies inside the actor's
jurisdiction, and its account covers the cost. A government's jurisdiction on the map is the
`bounds` of its own territory and of every territory inside it, so the nation can act on the
mapped city while the city cannot act beyond its own tiles. Jurisdiction decides who may act and
who pays; physical flows (roads, electricity, water) cross territory lines freely.

**City limits** ([ADR-055](../../../docs/adr/civitas/ADR-055-city-limits-on-the-full-map.md)):
with `cityLimits` other than `open`, a new city owns only its start area, two blocks (1.6 km²)
on the block grid at the end of the regional highway (`limits.ts`), and the rest of the map is
the province's land, drawn from the start. On maps wider than 2.5 km the highway runs in from the west to the
edge of the plateau, half a block short of the bluff, so on the full map the estuary lies
0.5–1 km east of the city's limits, one or two parcels a growing city can buy to reach the
shore; small maps keep the highway at a quarter of their width. Zoning, streets and buildings stop at the limits
(`command.outside-limits`). Avenues and larger roads, utility lines and river or coastal pumps
may cross land the city does not own, paying the province a right of way of a fifth of each
crossed tile's land price (`RIGHT_OF_WAY_SHARE`), at least the rural price of 1 peso a m²;
previews report it beside the cost and the ledger records it as `right-of-way`. The city
grows by buying (`buy-land`): the province offers the land touching the limits in parcels of up
to 41 ha, cut along the 64-tile block grid and the water, and sells each at once, the price paid
to the province and recorded as `land-purchase`. Farmland costs 1 peso a m², so a first parcel
costs a town of 500 residents about 7–9 months of its surplus; near a larger city land is priced
from the rent at the city's edge, falling with distance. `landPurchase: half` halves every
parcel. Each purchase puts the land beyond it on offer, a parcel no longer on offer is refused
(`command.not-on-offer`), and the page asks for the offers with a `parcels` request. Open maps
sell nothing. Every purchase is a cession agreement, shown in the agreement history with the
seller's answer: the land changes hands on acceptance, and the price is paid at once or in up to
360 monthly instalments (`months`), the first on purchase and the rest at each month's close as
`land-purchase`. Under `cityLimits: neighbours` (Realistic), the land beyond 3 km of the city's
first land in the direction of Conurbano Norte, Oeste or Sur belongs to that city, and the
province keeps the ring in between. A neighbour's outskirts come on offer once the limits reach
them, ceded through the province at the land's own price, as province land at that distance costs,
and recorded as `land-cession`; the hectares ceded come out of the land the neighbour has left
to build on, so that city grows less. Its core, beyond 6 km, is never offered
(`core-land`), and an offer below the asking price is refused (`below-asking`). Estuary water
plants and other major works need land the city owns. The save keeps the city's territories in
`limits`.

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
`world.transfer`, so the sum of all balances changes only at unbounded accounts. Balances are
whole centavos; `toUnits` reads them in currency units for display.

The founding moves 400,000 from the national treasury to the municipality and 600,000 from the
external market to the developers.

## Land and leases

The nation owns the land and leases it ([ADR-015](../../../docs/adr/civitas/ADR-015-parcels-leases-and-a-land-market.md)).
The `land` owner keeps `parcels`, each with its lease, and the owner of each building on one.

- **Leasing a site**: a developer leases each site it builds on from the nation, which creates
  a parcel for that site. The premium is the residual land value the type's rents support,
  times the `reservePrice` setting.
- **Paying the premium**: by default (`premiumPayment: monthly`) it is paid in instalments over
  the lease at 8% a year; at `upfront` it is paid at once.
- **Terms** follow the lease settings: years per use, renewal and its price, resale, ground rent
  (about 5% of the premium a year under `share-of-premium`).
- **At expiry** a lease renews unless the zoning no longer permits its use; otherwise the land
  and the holder's buildings return to the government.

**Land value** ([ADR-047](../../../docs/adr/civitas/ADR-047-land-value-from-what-is-nearby.md)) prices every place for homes, commerce and industry, and the
lease premium follows it at the lot. A base comes from the jobs within reach at peak-hour travel
times and grows slower than the city: about 4% of rent in a town of a thousand, 16% in a centre
of 100,000 and 60% in one of ten million. Nearby effects, each fading with distance, multiply it:

- **raising it**: parks, schools and clinics, a river or sea edge, busy streets for shops, and
  highway access for industry and commerce;
- **lowering it**: noise from 55 to 70 dB(A) (up to 15% for homes, 5% for commerce) and PM2.5
  up to 15 µg/m³ over the regional background (up to 20% and 7%), read from the city's emission
  fields and ignored by industry; potholed roads; and floods in the last ten years.

A place's breakdown names, for noise and air, whether traffic, industry or another source
contributes most. A home's rent is the city's rent level per m² × (1 + its land value for
homes), in what households pay and in the budget newcomers weigh.

Nearby effects at most double a place's value or take 70% of it. They are stamped on a 40 m
grid, updated only where their sources change, and never saved. Buildings from before leasing
have no lease.

**Platting**: zoning plats the area it zones. Lots run back from each street beside the block,
20 × 30 m for homes, shops and mixed use and 40 × 40 m for industry; what no strip reaches stays
one interior lot. A lot never covers a road, water or another parcel. Lots start unleased, held
by the government that owns the land; rezoning re-plats unleased lots for the new zone, and
dezoning removes them (a `parcel-removed` change). A lease takes its footprint out of the lots
it overlaps, and what remains of each stays platted as smaller lots, so parcels never overlap.
The `plat` command re-plats an area's unleased lots at another size. Subdividing,
consolidating and reserving parcels, tendering lots and roads trimming lots are not modelled
yet.

## Content packs

Building types and scenarios are content: JSON packs loaded and merged into the `ContentSet` a
world reads through `world.content`
([ADR-026](../../../docs/adr/civitas/ADR-026-data-content-packs-without-code.md), through step 5). The code lives in
`app/services/content/`: `schema.ts`, `load.ts` and `core.ts`.

- **Parsing**: `parsePack` refuses unknown fields, unknown capabilities, kinds no mechanic reads
  yet, and ids outside the pack's `<pack>/<name>` prefix.
- **Merging**: `loadContent` loads the core pack first, then the rest by their requirements,
  ties broken by id.
- **Overrides** apply only to entries of a pack the overriding pack requires. Capabilities merge
  key by key, and `null` removes a field. Two packs changing one field conflict unless one
  requires the other.
- **Renames** keep old ids working through `aliases`.
- **The core pack** is assembled from the catalog and holds to the same schema.

A save embeds the content its world was founded with, so a game keeps its rules for good.
Building helpers (`efficiency`, `households`, `effectiveJobs`, `vacantDwellings`,
`monthlyRent`) take `world.content` as an argument.

## Buildings

A `Building` is one physical structure:

- **`type`**: an id in `BUILDING_TYPES` (`catalog.ts`), which fixes its footprint, costs,
  construction time, upkeep, builder and capabilities.
- **`x`, `y`, `width`, `height`**: the footprint, anchored at its north-west tile. No two
  footprints share a tile, and none covers water or a road.
- **`yard`**: a zoned building's lot beyond its footprint, as rectangles of `x, y, width,
  height` in turn: a garden for homes and mixed use, a car park for shops and offices, a loading
  yard for industry. Lots never share a tile and hold only their zone's land, off roads and
  water; a building the player places has none.
- **`owner`**: the account that paid for it and pays its wages, upkeep and utility bills.
- **`status`**: `construction` until `completesAt`, then `operating`.
- **`network`**, **`connected`**: the road component beside it, and whether that component
  reaches the regional highway.
- **`service`**: the share of its electricity and water demand being met.
- **`residents`**, **`workers`**: set daily by the census. A home's residents fill its
  dwellings, and each occupied dwelling is one household that pays rent by its floor area.

Building types come in two kinds. `zone` types (houses, apartments, shops, offices, mixed-use,
workshops, factories) are raised by private developers on matching zoned land. `government`
types (schools, technical schools, clinics, generators, solar farms, water pumps, wells, extractors, parks, ports) are placed by a
government holding the power their category needs. They open at once, except the port, which
is built in 90 days.

**Density tiers** cap how many floors a zone building may have, kept per zoned tile. The core
pack lists `low` (up to 3 floors), `medium` (8), `high` (20) and `skyscraper` (no limit; homes,
shops and mixed use, not industry). Each type states its `floors`, and a developer raises it
only where every tile of its footprint allows them. A content pack may list `densities` (id,
`maxFloors` or null, the zones it applies to, `minLocationRent`); the last pack in load order
that lists them replaces the list, and one whose limits don't rise or that leaves a zone with no
tier is refused as `invalid-densities`. Building a road clears a tile's tier with its zone.

| Taller types         | Floors  | Holds                         |
| -------------------- | ------- | ----------------------------- |
| mid-rise apartments  | 7       | 140 residents                 |
| high-rise apartments | 16      | 400 residents                 |
| residential tower    | 35      | 800 residents                 |
| office building      | 8       | 140 jobs                      |
| office tower         | 18      | 520 jobs                      |
| office skyscraper    | 40      | 1,200 jobs                    |
| mixed use            | 7/15/30 | homes over shops, three sizes |
| industrial loft      | 5       | industry                      |
| vertical factory     | 12      | industry                      |

Cost, construction time, upkeep and water rise with height; electricity is drawn at the
per-home and per-job rates of lower buildings plus a little for lifts and pumps (about 0.15 to
0.18 kW a resident, 0.7 to 0.8 kW a job). Today's houses, apartments, shops, offices, mixed use,
workshops and factories fit within `low`.

A type may name the ground it needs in `site` (`SiteRequirements`, heights in metres):
`maxSlope` (the most the footprint's lowest and highest tiles may differ), `minElevation`,
`maxElevation`, `coastal` (a tile beside the footprint is sea) and `waterside` (a tile beside it
is any water).

| Types                                                                          | Site                                                |
| ------------------------------------------------------------------------------ | --------------------------------------------------- |
| house, shop, workshop, school, technical school, clinic, generator, solar farm | slope at most 2 m                                   |
| apartments, offices, mixed use, factory                                        | slope at most 1 m: level ground at 2 m steps        |
| water pump                                                                     | slope at most 4 m, beside water                     |
| well                                                                           | slope at most 4 m                                   |
| port                                                                           | slope at most 2 m, at most 6 m high, beside the sea |
| park                                                                           | any ground                                          |

The **port** is 6 × 4 tiles, needs the `ports` power, costs 400,000, takes 90 days to build,
costs 6,000 a month in upkeep, and offers 40 jobs.

`ExternalConnection`s mark where the city meets outside infrastructure: the regional highway's
first tile carries the road, electricity and water links.

## Technology

Technologies and eras are catalog data in `technology.ts`
([ADR-016](../../../docs/adr/civitas/ADR-016-technologies-as-data-kept-by-each-building.md)). A technology is
`enabling` (a type needs it to be built) or `improving` (it scales a type's figures). Eras start
in a year and make technologies available or retire them: `present` (2015), `near` (2030) and
`late` (2045, which retires diesel generation).

- **Requirements**: a type lists the enabling technologies it needs in `BuildingType.requires`:
  the generator needs `diesel-generation`, the solar farm `crystalline-pv` and the water pump
  `fixed-speed-pumping`.
- **The game year** is the setting `startYear` plus the years played.
- **New construction records** the technologies its era offers in `building.technologies`, and
  its cost and figures follow that record for good. Every system reads a building's figures
  through `capabilitiesOf(building)`, which applies them. A present-era pump draws 30% less
  electricity; from 2030 a solar farm gives 20% more output at 10% more cost.
- **Retirement**: with `retireTechnology` set to `by-era`, a type whose required technology is
  retired is refused as `technology-unavailable`, for governments and developers alike, so
  diesel generators stop being built in 2045.
- **Older buildings** carry no record and read their type's figures unchanged.
- **Renovation**: the `renovate` command re-records a standing building's technologies with what
  new construction would record today. Its owner, or a government holding its category's power
  over a public building, pays the highest renovation share among the added technologies times
  the type's construction cost under them (`renovation`); a solar farm from before 2030 gains
  tracking panels for 35% of the new price. A type with construction days is `renovating` for
  that long and works again when `renovation-complete` fires.
- **Renewal**: each month the `renewal` system lists the government buildings whose renovation
  repays itself within 10 years (`PAYBACK_YEARS`), counting upkeep, bills and output at the
  scenario's tariffs, in `diagnostics().renewal`. Under the `asset-renewal` policy they wait for
  approval (`on-approval`, the rule when none is in force) or are renovated at once while the
  treasury can pay (`automatic`).

## Population

`population` maps a territory id to its `Demographics { cohorts }`: one count per age band in
`AGE_BANDS` (`demography.ts`). Today the playable territory is the one with cohorts. People
are counts, so a city of a million costs the same to simulate as a city of a hundred.

### Qualifications

`population[*].qualified[qualification][band]` counts residents holding each qualification, a
subset of each age band, every person counted under the most advanced one they hold
(`qualifications.ts`, 16 qualifications with what each implies and a wage factor). Qualified
residents age, die, arrive and leave with their band; arrivals bring `QUALIFICATION_MIX` by
age. The `population` owner moves people between qualifications with
`{ kind: "qualify", band, from, to, count }`, and its `age` request takes per-band `deaths` and
`ageing`.

## Layers and chunked storage

Six tile layers cover the map, one byte per tile; five are saved, and `transport` is derived
from the road graph:

| Layer        | Codes                                                        |
| ------------ | ------------------------------------------------------------ |
| `terrain`    | grass 0, water 1, sand 2                                     |
| `elevation`  | height in steps of `elevationStep` metres above sea level    |
| `vegetation` | none 0, trees 1; anything built clears it                    |
| `zoning`     | none 0, residential 1, commercial 2, industrial 3, mixed 4   |
| `transport`  | none 0, street 1, highway 2; derived from `roads`, not saved |
| `soil`       | a soil class (`soil.ts`)                                     |

A `TileLayer` (`layer.ts`) stores its grid as 32 × 32 chunks of `Uint8Array`, allocated on the
first write of a value other than the layer's fill. A mostly empty layer such as `transport`
holds a handful of chunks. Saved, a layer is `{ width, height, chunkSize, fill, chunks }`, each
chunk base64-encoded under its `cx:cy` key in sorted order. `TileLayer.nonFill()` lists the
tiles that differ from the fill, and the runtime-only `World.groundRevision` counts writes to
terrain, elevation and soil, and the runtime-only `World.vegetationRevision` counts changes to
trees, so derived maps such as drainage and flood risk rebuild only when
the ground changed.

## Roads

Roads are saved as a graph, `world.data.roads: { nodes, segments }` (`road-graph.ts`,
[ADR-019](../../../docs/adr/civitas/ADR-019-roads-as-a-segment-graph.md), step 3). Nodes sit at junctions, dead ends,
changes of road class, connections and chunk borders; segments run between them, and a
segment keeps its id through edits. The `transport` layer is rebuilt from the graph.

Each segment has a design, an owning government and an optional toll. `ROAD_DESIGNS`
(`roads.ts`):

| Design       | Name          | Lanes each way | Speed    | Cost per metre |
| ------------ | ------------- | -------------- | -------- | -------------- |
| `street-2`   | Street        | 1              | 40 km/h  | 22             |
| `avenue-4`   | Avenue        | 2              | 50 km/h  | 48             |
| `arterial-6` | Arterial      | 3              | 60 km/h  | 75             |
| `motorway-6` | Motorway      | 3              | 100 km/h | 140            |
| `motorway-8` | Wide motorway | 4              | 100 km/h | 180            |

The map is divided into districts, one per 32-tile chunk, and the road distance and free-flow
travel time between every pair of districts are measured (`zones.ts`), with travel times
congested by the weekly morning peak. Land premiums read both.

**Street numbers and names** ([ADR-064](../../../docs/adr/civitas/ADR-064-street-numbers-and-names.md)):
every segment carries its street's permanent number (`street`), by direction and position as in
Bogotá, one number every 70 m from the map's edges: `eo-5` is east–west street 5, `ns-10a` a
north–south street that came after street 10. Segments continuing straight through a junction
share a number, splits and extensions keep it, and a street keeps it until its last segment is
gone. `name-street` names a stretch for free, and an empty name returns it to the number alone;
`suggestStreetName` offers a name the city does not use yet, suited to the kind of road, from
the Argentine list, another on each attempt.

## Neighbourhoods

Neighbourhoods ([ADR-050](../../../docs/adr/civitas/ADR-050-neighbourhoods-named-by-the-city.md)) are the places the city names, apart from the districts above. Water,
avenues and anything larger divide the land; streets do not. An area wider than about 1 km is
cut into blocks of about 640 m. At each month's start, an area where 100 people live or 100
work is named, its name pinned to its first building's tile. The name never moves, and a
neighbourhood that empties keeps it. When an avenue goes, the older name covers both sides,
and the other returns with the avenue. Each record notes a `feature` beside it (`water`,
`highway` or none). A `neighbourhood` change reports it `founded`, `merged`, `parted` or
`renamed`. `neighbourhoodAt` and `neighbourhoodOf` find the one at a tile or building (none on
water or unnamed land), and `neighbourhoods(world)` counts residents and workers in each.

## Soil

Every tile has a soil class ([ADR-037](../../../docs/adr/civitas/ADR-037-soil-layer-and-finite-resource-deposits.md),
steps 1–3): loess on the plateau, river silt (`alluvial`) beside the river and the coast, wet
clay (`hydromorphic`) on the lowest wet ground beside water, and sand on the shore. Grading that
fills land or reclaims water leaves `made-ground`; cutting keeps the soil.

| Class          | Bears (kPa) | Foundation cost per m² | Infiltration |
| -------------- | ----------- | ---------------------- | ------------ |
| `loess`        | 150         | 0                      | 0.12         |
| `alluvial`     | 60          | 180                    | 0.08         |
| `hydromorphic` | 40          | 260                    | 0.03         |
| `sand`         | 100         | 60                     | 0.30         |
| `made-ground`  | 50          | 220                    | 0.10         |

A type may declare `site.load` in kPa. Where the weakest soil under the footprint bears less,
construction costs that soil's foundation cost × the footprint's m² more. Apartments, offices,
mixed use and factories press 100 kPa and houses 40, so they pay for piles on silt, wet clay
and made ground, and nothing on loess. Piled foundations carry four times the weakest soil's
bearing capacity, so towers stand only on loess and high-rises are refused on waterlogged ground;
a site the ground cannot carry is refused as `soft-ground` for anyone who builds there. The shallow aquifer's rain recharge is weighted by the
open ground's infiltration.

**Deposits** (`world.data.deposits`, `resources.ts`; step 4) are finite stocks of a resource
under part of the map. The default map has three: estuary sand along the east edge, surveyed
from the start, and tosca and brick clay under parts of the plateau, hidden until surveyed.
With `resourceDiscovery: revealed` every deposit shows from the start. Extractors (tosca quarry
120 t a day, clay pit 80 t a day, and the coastal sand dredger berth 200 m³ a day) need a
revealed deposit of their resource under them, or are refused with `no-deposit`; a content
pack sets this with `extracts: { resource, perDay }`. Farms and rural zoning are not modelled
yet.

## Elevation

The elevation layer measures metres above sea level in steps of `config.elevationStep` (2 m by
default), so one byte spans 0 to 510 m. `elevation.ts` reads it: `elevationAt(world, point)`
answers a tile's height in metres, `levelFor(metres, step)` converts back to a layer step, and
`isSea` and `isWater` classify water. A water tile stores its surface's height: the sea is water
at `SEA_LEVEL` (0 m), and a river's surface falls toward it. No land lies below the water beside
it.

Height shapes building: a road climbs at most `config.roadMaxClimb` (2 m, one step over a 10 m
tile) between consecutive tiles of its route, including stretches it reuses, and a steeper route is
refused as `uneven-ground`. A building's site requirements read the heights under and beside
its footprint. The `grade` command reshapes the ground, priced by `earthworks` (12 per m³ cut or
filled) and `reclamation` (30 per m³ of fill that turns water into land); see
[simulation-rules.md](./simulation-rules.md#grading).

## Generated terrain

`generateTerrain` (`terrain.ts`) draws from the world seed's `terrain` stream and shapes a new
map like Buenos Aires on the Río de la Plata, in metres:

- **The sea** runs along the east edge at 0 m, behind a coastline that wanders a few tiles.
- **A low coastal strip** rises from the shore to 6 m, under a two-tile bluff (the barranca)
  that climbs to the plateau.
- **The pampa plateau** rolls from 20 m up by the scenario's `relief` (15 m by default, so 20 to
  35 m). Off the bluff, neighbouring land tiles differ by at most one elevation step, so a street
  can follow the ground anywhere; a higher `relief` scales that limit by `relief / 15` steps.
- **A river** rises on the south edge and meanders north-east into the sea, its surface falling
  from 12 m to sea level, in a valley whose sides climb one step a tile.
- **Sand** lines the water, and **forest** covers 15% of the land.

A corridor along the highway row, across the west 40%, stays level, treeless grass and blends
into the land around it over four tiles. The regional highway then runs 25% of the width in from
the west. A scenario passes `elevationStep` and `relief` to raise mountains:
`generateTerrain(layers, random, { highwayRow, elevationStep, relief: 500 })`.

## Policies

A policy is catalog data over a mechanism a system runs ([ADR-030](../../../docs/adr/civitas/ADR-030-policies-and-laws-as-data.md)).
`POLICIES` (`policies.ts`) lists each under a stable id `<mechanism>/<name>`, with the mechanism
`key` it sets, the `power` it needs, its `enactment` (decree or law) and its parameters, each
with a unit, default, minimum, maximum and the system that reads it (`readBy`). A government
holds at most one policy per mechanism in `Government.policies`, saved and sent to the page
with the `government` change.

A scenario's `policies` (scenario packs accept them too) are enacted at founding:
`enactAtFounding` gives each, at its default parameters with `enactedAt: 0`, to the innermost
government over the playable territory that holds its power. Argentina enacts per-student
payment, strict grade progression, merit scholarships, universal public insurance, private-primary coordination
and recoverable advances, all held by the city. Saves from before keep no policy.

Mechanisms: `utility-tariffs`, under the `infrastructure` power, the healthcare mechanisms
`health-coverage`, `health-coordination` and `health-advances`, and `school-funding`
([simulation-rules.md](./simulation-rules.md#education-and-healthcare-daily)):

| Policy                                                                                 | Enactment | Parameters                                                                                                                                                |
| -------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `street-utilities/along-streets`                                                       | —         | a new street lays power and water lines under it and charges for them; the rule when none is in force                                                     |
| `street-utilities/by-hand`                                                             | —         | streets lay no lines; the player lays them                                                                                                                |
| `utility-tariffs/flat`                                                                 | decree    | `electricityTariff` (0.18 a kWh), `waterTariff` (1.4 a m³), the scenario's prices by default                                                              |
| `utility-tariffs/cross-subsidy`                                                        | law       | the two tariffs, plus `householdShare` (0–1, default 0.5) and `businessMultiplier` (1–5, default 1.5)                                                     |
| `asset-renewal/on-approval`                                                            | —         | public buildings worth renovating wait for approval; the rule when none is in force                                                                       |
| `asset-renewal/automatic`                                                              | —         | public buildings worth renovating are renovated at once while the treasury can pay                                                                        |
| `asset-maintenance/full`                                                               | —         | funds all the maintenance assets need; the rule when none is in force                                                                                     |
| `asset-maintenance/budget`                                                             | —         | `funded` (1, from 0 to 1.5): the share of assets' maintenance need a government pays                                                                      |
| `school-transport/none`                                                                | —         | no school transport; the rule when none is in force                                                                                                       |
| `school-transport/public-buses`                                                        | —         | `busMinutes` (75), `perPupilKm` (0.25): buses paid by the government holding the education power                                                          |
| `school-transport/family-paid`                                                         | —         | the same reach, paid by households                                                                                                                        |
| `scholarships/none`                                                                    | —         | no scholarships; the rule when none is in force                                                                                                           |
| `scholarships/merit-tiers`                                                             | —         | `meritScore` (90), `excellenceScore` (95), `meritIncrement` (60), `excellenceIncrement` (120): a monthly payment per scholar to the school's provider     |
| `school-funding/public-provision`                                                      | —         | none; public schools funded by their owner, the rule when no policy is in force                                                                           |
| `school-funding/per-student-payment`                                                   | —         | `perStudent` (180 a month): the education government pays private schools per enrolled pupil                                                              |
| `grade-progression/strict`, `compensatory`                                             | —         | `pass` (70): the score a pupil needs to move up; `compensatory` is the rule when none is in force                                                         |
| `grade-progression/automatic`                                                          | —         | every pupil moves up                                                                                                                                      |
| `health-coverage/universal-public-insurance`                                           | —         | `benefitShare` (0.7): the public plan's share of a charge                                                                                                 |
| `health-coverage/private-plans-only`                                                   | —         | no public plan                                                                                                                                            |
| `health-coordination/private-primary`, `public-primary`, `public-only`, `private-only` | —         | which plan pays a claim first, or alone; `private-primary` when none is in force                                                                          |
| `health-advances/recoverable-advances`                                                 | —         | `affordableShare` (0.1), `monthlyInterest` (0), `writeOffYears` (10): the government advances unpaid balances to clinics and recovers them in instalments |
| `health-advances/no-advances`                                                          | —         | clinics forgo what households cannot pay at once                                                                                                          |

Under the cross-subsidy, households pay `householdShare × tariff`, businesses
`businessMultiplier × tariff` and governments the tariff. `policyFor` decides which policy
applies over a territory: the innermost government over it or its ancestors that holds the
power and has a policy enacted for the mechanism; with none, the scenario's prices apply.

## Game settings

`config.settings` (`GameSettings`, `settings.ts`) holds the gameplay rules chosen when a game
starts, kept for the life of the game. A new game picks one of three presets and may adjust
any key: **Realistic** (the default, each record's own defaults), **Relaxed** (every system,
softer surprises) and **Sandbox** (every government under the player's control, surprises and
wear off). A dash means the preset keeps Realistic's value.

| Setting                                               | Realistic        | Relaxed   | Sandbox   | Record             | Notes                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------- | ---------------- | --------- | --------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode`                                                | municipal        | —         | sandbox   | ADR-028            | the player governs only their government; sandbox lets them act as any                                                                                                                                                                                                                                        |
| `landTenure`                                          | leasehold        | —         | —         | ADR-015            |                                                                                                                                                                                                                                                                                                               |
| `leaseYears…` (residential / commercial / industrial) | 99 / 60 / 30     | —         | —         | ADR-015            | years                                                                                                                                                                                                                                                                                                         |
| `leaseRenewal`                                        | unless-planned   | —         | —         | ADR-015            | or always-revert                                                                                                                                                                                                                                                                                              |
| `renewalPrice`                                        | premium          | free      | free      | ADR-015            |                                                                                                                                                                                                                                                                                                               |
| `leaseResale`                                         | free             | —         | —         | ADR-015            | or transfer-duty, forbidden                                                                                                                                                                                                                                                                                   |
| `leaseTransferDuty`                                   | 0.02             | —         | —         | ADR-015            | share of the price                                                                                                                                                                                                                                                                                            |
| `groundRent`                                          | none             | —         | —         | ADR-015            | or share-of-premium                                                                                                                                                                                                                                                                                           |
| `landPricing`                                         | tender           | posted    | posted    | ADR-015            |                                                                                                                                                                                                                                                                                                               |
| `reservePrice`                                        | 0.7              | 0.4       | 0.4       | ADR-015            | share of the land's residual value asked as the lease premium; a game keeps the share it started with                                                                                                                                                                                                         |
| `startYear`                                           | 2025             | —         | —         | ADR-016            |                                                                                                                                                                                                                                                                                                               |
| `retireTechnology`                                    | by-era           | never     | never     | ADR-016            |                                                                                                                                                                                                                                                                                                               |
| `privateRenovation`                                   | when-it-pays     | —         | —         | ADR-016            | or on-order                                                                                                                                                                                                                                                                                                   |
| `failures`                                            | normal           | rare      | off       | ADR-018            | or frequent                                                                                                                                                                                                                                                                                                   |
| `wear`                                                | on               | slow      | off       | ADR-018            | or original, for saves from before version 42; slow wears at half the pace                                                                                                                                                                                                                                    |
| `truckWear`                                           | on               | —         | —         | ADR-057            | or off: waste truck passes wear the roads they use like 1,000 cars each; saves before version 69 play off                                                                                                                                                                                                     |
| `repairs`                                             | crews-and-depots | —         | instant   | ADR-018            |                                                                                                                                                                                                                                                                                                               |
| `busOperation`                                        | public           | —         | —         | ADR-021            | or contracted                                                                                                                                                                                                                                                                                                 |
| `transitRiders`                                       | everyone         | —         | —         | ADR-062            | or drivers: whether commuters without a car (half walking at 4.8 km/h, half cycling at 15) take the bus when it beats their own way; saves before version 66 play drivers                                                                                                                                     |
| `commuteOpinion`                                      | ignored          | —         | —         | ADR-063            | or judged: each district weighs its door-to-door commute, jam minutes counted twice, against what a city its size expects (8 minutes in a town, 10 at 100,000, 25 at ten million), naming distance from work or jams when unhappy; every game plays ignored for now                                           |
| `weather`                                             | normal           | steady    | steady    | ADR-036            |                                                                                                                                                                                                                                                                                                               |
| `climateTrend`                                        | none             | —         | —         | ADR-036            | or warming                                                                                                                                                                                                                                                                                                    |
| `hazards`                                             | on               | —         | off       | ADR-038            | storms and surges                                                                                                                                                                                                                                                                                             |
| `hazardFrequency`                                     | rare             | —         | —         | ADR-038            | or frequent: three times as common                                                                                                                                                                                                                                                                            |
| `resourceDiscovery`                                   | survey           | revealed  | revealed  | ADR-037            |                                                                                                                                                                                                                                                                                                               |
| `sewerRequirement`                                    | dense            | nowhere   | nowhere   | ADR-040            | or dense (a new home taking its hectare past 150 residents needs a sewer at its lot) or everywhere (every zoned building needs one), under `sanitation: modelled`; standing buildings keep working; Realistic moves to dense once the year-20 growth check holds with it                                      |
| `internet`                                            | on               | —         | off       | ADR-044            | or off: no fibre network; older saves play with it on                                                                                                                                                                                                                                                         |
| `gas`                                                 | on               | —         | off       | ADR-044            | or off: no gas network; older saves play with it on                                                                                                                                                                                                                                                           |
| `legislature`                                         | bills            | decree    | decree    | ADR-029            | bills: the player's taxes, loans and laws go to a vote; decree: they apply at once                                                                                                                                                                                                                            |
| `opposition`                                          | proposes         | silent    | silent    | ADR-049            | proposes: opposition blocs announce tax bills and demand buildings or full maintenance; silent: they propose none                                                                                                                                                                                             |
| `vacancyRents`                                        | fall             | fall      | fall      | ADR-051            | or hold: whether rents fall below their level while more than 5% of homes stand empty; saves before version 47 play hold                                                                                                                                                                                      |
| `wages`                                               | qualified        | qualified | qualified | ADR-051            | or flat: whether each job pays the qualification its post uses; saves before version 46 play flat                                                                                                                                                                                                             |
| `exposureCare`                                        | counted          | counted   | counted   | ADR-035            | or ignored: whether dirty air and noise raise residents' care need; saves before version 45 play ignored                                                                                                                                                                                                      |
| `missingServices`                                     | felt             | light     | light     | ADR-034            | or light: how much a town without schools or care loses as word of it spreads; saves before version 44 play light                                                                                                                                                                                             |
| `streetsOpinion`                                      | judged           | —         | —         | ADR-029            | or ignored: whether residents' approval judges the potholes on the streets they drive                                                                                                                                                                                                                         |
| `staffing`                                            | qualified        | —         | any       | ADR-033 to ADR-035 | who may staff schools and clinics                                                                                                                                                                                                                                                                             |
| `taxAssignment`                                       | shared           | local     | local     | ADR-031            | who levies each tax, and whether revenue is shared                                                                                                                                                                                                                                                            |
| `growthPace`                                          | fixed            | fixed     | fixed     | ADR-054            | or slow, normal, fast: the industrial market and the region grow with the city                                                                                                                                                                                                                                |
| `housingPressure`                                     | full             | soft      | off       | ADR-051            | rent burden moves households and scarcity raises rents; soft uses gentler thresholds, off neither                                                                                                                                                                                                             |
| `generationFuel`                                      | bought           | —         | —         | ADR-045            | or free: diesel generators burn fuel nobody pays for                                                                                                                                                                                                                                                          |
| `cityLimits`                                          | neighbours       | province  | open      | ADR-055            | where the city may build: open on the whole map, or within its limits, buying from the province and, with neighbours, its neighbours; saves before version 49 play open                                                                                                                                       |
| `landPurchase`                                        | full             | half      | —         | ADR-055            | price of land bought beyond the limits                                                                                                                                                                                                                                                                        |
| `mapSize`                                             | full             | —         | —         | ADR-055            | the map a new game is founded on: full (Buenos Aires, 14 × 14 km), large (10 km), medium (5 km) or classic (1.3 × 1 km), always open                                                                                                                                                                          |
| `studentMigration`                                    | counted          | —         | —         | ADR-034            | or ignored: whether secondary graduates leave to study and graduates leave for want of work; saves before version 50 play ignored                                                                                                                                                                             |
| `universityFunding`                                   | nation           | —         | —         | ADR-034            | or province, city: who runs a university in a city of 30,000 or more                                                                                                                                                                                                                                          |
| `oilMarket`                                           | normal           | steady    | steady    | ADR-045            | or volatile: how the world oil price moves; saves before version 51 play steady                                                                                                                                                                                                                               |
| `vehicleFuel`                                         | bought           | —         | —         | ADR-045            | or free: whether cars and freight pay for their fuel; saves before version 52 play free                                                                                                                                                                                                                       |
| `fertility`                                           | today            | —         | —         | ADR-034            | or high: about 1.5 or 2.9 children per woman; saves before version 54 play high                                                                                                                                                                                                                               |
| `shopping`                                            | local-shops      | —         | —         | ADR-051            | or anywhere: whether households spend in the region what the city's shops cannot serve; saves before version 56 play anywhere                                                                                                                                                                                 |
| `tenure`                                              | census           | —         | —         | ADR-051            | or everyone-rents: households own, rent or live informally by class, owners paying a fifth of rent; saves before version 59 play everyone-rents                                                                                                                                                               |
| `ownership`                                           | mostly-outside   | —         | —         | ADR-051            | or residents: the share of business dividends the city's households receive, a fifth or four fifths; saves before version 60 play residents                                                                                                                                                                   |
| `arrivals`                                            | open-posts       | —         | —         | ADR-051            | or city-mix: whether newcomers join the class the jobs they take pay, or arrive in the Buenos Aires mix; saves before version 61 play city-mix                                                                                                                                                                |
| `sanitation`                                          | modelled         | —         | off       | ADR-040            | or off: sewers, outfalls, treatment works and cesspits; Sandbox and saves before version 62 play off                                                                                                                                                                                                          |
| `waste`                                               | collected        | —         | off       | ADR-057            | or off: waste made, depots, dumps and landfills, with the province collecting until the city ends its agreement; saves before version 63 play off                                                                                                                                                             |
| `pensions`                                            | national         | —         | —         | ADR-051            | or none: whether residents aged 65 or over draw a national pension; saves before version 53 play none                                                                                                                                                                                                         |
| `premiumPayment`                                      | monthly          | —         | —         | ADR-015            | land premiums in instalments at 8% a year, or upfront                                                                                                                                                                                                                                                         |
| `landIncome`                                          | building         | —         | —         | ADR-015            | or spendable: whether land premiums go to the government's capital fund, spent only on building and land, or join its treasury; saves before version 68 play spendable                                                                                                                                        |
| `wageLevel`                                           | town             | —         | —         | ADR-051            | or city: whether a new town starts at 0.65 of the City of Buenos Aires' wages and earns its way up, or pays the City's from the start; saves before version 72 play city                                                                                                                                      |
| `wasteTolerance`                                      | by-class         | —         | —         | ADR-057            | or everyone: whether a city buried in uncollected waste keeps drawing the poorer classes while it has jobs and homes they can pay, losing families from the lower middle class up and drawing them back gradually once collection resumes, or repels every class alike; saves before version 73 play everyone |
| `streetLitter`                                        | simulated        | —         | —         | ADR-065            | or off: each district's foot traffic drops litter that sweeping, bins and residents' habit set, weighing on land value and approval; saves before version 75 play off                                                                                                                                         |
| `propertyTax`                                         | levied           | —         | —         | ADR-031            | or none: the city taxes homes' rental value in five bands by the family's class; saves before version 74 play none                                                                                                                                                                                            |
| `landValuation`                                       | rent-paid        | —         | —         | ADR-015            | or list-rent: land valued on the rent residents pay at the town's wage level, phased in from 5,000 to 15,000 residents; saves before version 74 play list-rent                                                                                                                                                |

Only `mode` acts today: in `municipal` the host refuses a page command for any government but
the player's with `not-controlled`, and in `sandbox` the page may act as any government
(`controlledGovernments` and `refuseUncontrolled` in `institutions.ts`). The other keys are
recorded and take effect as their systems land.

## Saves and versions

`WorldState.version` is 75. `World.fromJSON` passes every save through `migrateState`
(`world.ts`), which brings an older shape up to the current one, one version at a time, before
anything reads it. Each saved version is its own flat type, one level from the current
`WorldState` ([ADR-053](../../../docs/adr/civitas/ADR-053-saved-world-versions-are-flat-types.md)): a new version writes
`WorldStateVN` as the current state with its changed fields in their old shapes, adds
`migrateVN`, and is listed in `SavedWorldState`.

- **Version 36 → 37**: older saves play at `growthPace: fixed`, with an `exportMarket` of their
  configured industrial market.
- **Version 37 → 38**: the save gains an empty `neighbourhoods` list, named at the next month's
  start.
- **Version 38 → 39**: older saves play at `housingPressure: off`, so households never move for
  rent and rents never rise for scarcity until the player switches it on.
- **Version 39 → 40**: the save takes the core pack's health types, so its clinics stand on as
  health posts giving the same primary care, and the hospital modules become available to build.
- **Version 40 → 41**: older saves play at `generationFuel: free`, so their accounts stay as they
  were until the player switches diesel to bought.
- **Version 41 → 42**: a save that wore keeps `wear: original`, the road rules it was played with,
  and a save with wear off keeps it off; the player may switch either.
- **Version 74 → 75**: older saves play at `streetLitter: off`.
- **Version 73 → 74**: older saves play at `propertyTax: none` and `landValuation: list-rent`,
  and every government holds the five property bands at 0%.
- **Version 72 → 73**: older saves play at `wasteTolerance: everyone`.
- **Version 71 → 72**: older saves play at `wageLevel: city`.
- **Version 70 → 71**: every street is numbered on load.
- **Version 69 → 70**: buildings stay where they stand; on loading, the zoned land no building
  could use joins the lots beside it, as development leaves it after each start.
- **Version 68 → 69**: older saves play at `truckWear: off`.
- **Version 67 → 68**: older saves play at `landIncome: spendable` and may switch; each
  government's treasury gains an empty capital fund.
- **Version 66 → 67**: older saves play at `commuteOpinion: ignored`.
- **Version 65 → 66**: older saves play at `transitRiders: drivers`, so their riders and fares stay
  as they were.
- **Version 64 → 65**: the save's content gains the core pack's waste buildings.
- **Version 63 → 64**: the save's content gains the core pack's transport types, so an older
  city can build a bus depot and draw lines.
- **Version 62 → 63**: older saves play at `waste: off`, and the player's government gains the
  `urban-services` power.
- **Version 61 → 62**: older saves play at `sanitation: off`, so their streets lay no sewers,
  and the core outfall and treatment works join their content.
- **Version 60 → 61**: older saves play at `arrivals: city-mix`, newcomers arriving in the Buenos
  Aires mix.
- **Version 59 → 60**: older saves play at `ownership: residents`, households receiving four
  fifths of dividends.
- **Version 58 → 59**: older saves play at `tenure: everyone-rents`, every household paying full
  rent.
- **Version 57 → 58**: the save's content gains the core pack's aqueduct reception stations.
- **Version 56 → 57**: the save's content gains the core pack's water types it lacks, so a water
  storage tank becomes available to build.
- **Version 55 → 56**: older saves play at `shopping: anywhere`, every purchase from the city's
  businesses.
- **Version 54 → 55**: the save's content gains the core pack's water types it lacks, so a river
  reservoir becomes available to build.
- **Version 53 → 54**: older saves play at `fertility: high`, children at the earlier, higher
  rates.
- **Version 52 → 53**: older saves play at `pensions: none`, their retirees without income, as
  before.
- **Version 51 → 52**: older saves play at `vehicleFuel: free`, cars and freight on fuel nobody
  pays for.
- **Version 50 → 51**: older saves play at `oilMarket: steady`, fuel at the base oil price.
- **Version 49 → 50**: older saves play at `studentMigration: ignored`, every student at home,
  and `universityFunding: nation`.
- **Version 48 → 49**: older saves play at `cityLimits: open`, with their whole map open,
  `landPurchase: full`, and the map size nearest their own.
- **Version 47 → 48**: older games gain the estuary water plants to build; nothing they hold
  changes.
- **Version 46 → 47**: older saves play at `vacancyRents: hold`, so rents never fall below their
  level.
- **Version 45 → 46**: older saves play at `wages: flat`, every job at the same wage.
- **Version 44 → 45**: older saves play at `exposureCare: ignored`, so their care need is
  unchanged.
- **Version 43 → 44**: older saves play at `missingServices: light` and keep the service rule they
  had.
- **Version 42 → 43**: older saves play at `streetsOpinion: ignored`, so their approval keeps its
  rules until the player switches the streets on.
- **Version 35 → 36**: the save drops its `governance.fiscal` records, and the next month close
  writes them with running figures.
- **Version 34 → 35**: the save gains an empty `governance.fiscal`, filled as the next month
  closes.
- **Version 33 → 34**: older saves play with `opposition: silent`.
- **Version 32 → 33**: a Buenos Aires chamber gains its election calendar from the save's own
  date.
- **Version 31 → 32**: bills gain `votesAt` and `nextVoteAt`, and Buenos Aires's moderate
  opposition gains emergency support.
- **Version 30 → 31**: the save gains density tiers; an older save gets the core tiers and
  every zoned tile its zone's lowest tier, so it builds exactly what it did.
- **Version 29 → 30**: the save gains chambers and `bills`; older saves play with
  `legislature: decree`.
- **Version 28 → 29**: the save gains `floods` and starts with no flood history.
- **Version 27 → 28**: power and water move into lines of their own; every road gets a line of
  each under it, owned as the road is, so the same buildings stay served. Utility nodes carry a
  `design`; a node without one loads with its network's first design.
- **Version 26 → 27**: the save gains its scenario's deposits, full.
- **Version 25 → 26**: the save gains `opinion` and starts judging from the next month.
- **Version 24 → 25**: the save gains `agreements`, with none in force.
- **Version 23 → 24**: the map gains its soil, the classes a new world of the same seed and
  ground would have, so graded ground keeps its natural class.
- **Version 22 → 23**: the province's aggregate cities join the save; an older save resumes with
  none.
- **Version 21 → 22**: the save gains an empty school roll; schools seat their pupils the next
  day they run.
- **Version 20 → 21**: the save gains aquifers at their natural heads and the river at its
  normal flow.
- **Version 19 → 20**: the save gains `advances`, with none outstanding.
- **Version 18 → 19**: the save gains an empty `governance` record (no month streaks, no decisions).
- **Version 17 → 18**: roads become a graph of nodes and segments traced from the saved
  `transport` layer, with road access unchanged; the layer is no longer saved.
- **Version 16 → 17**: the save gains `providers`; existing schools and clinics get theirs on the
  next day's sync.
- **Version 15 → 16**: the save embeds its content; an older save takes the core content the
  first time it is opened.
- **Version 14 → 15**: taxes gain an assignment. The save takes `taxAssignment: "local"`, the
  player's government levies both kinds, the others none, and no sharing rules apply.
- **Version 13 → 14**: the world gains `weather` and the default climate, and draws its current
  month as a new game of the same seed would.
- **Version 12 → 13**: governments could not borrow, so the save starts with no loans and no
  revenue record (`debt: { loans: {}, revenue: {} }`).
- **Version 11 → 12**: residents gain qualifications, each age band seeded with
  `QUALIFICATION_MIX`.
- **Version 10 → 11**: the meter keeps billing periods. A version 10 meter becomes
  `meter.current`, and `meter.closed` starts empty at month 0.
- **Version 9 → 10**: every government starts with `policies: {}`.
- **Version 8 → 9**: the config gains `settings`. Older saves let nothing constrain the player,
  so they migrate to the Sandbox preset.
- **Version 7 → 8**: the save gains an empty `history` and the config `historyMonths` (240).
- **Version 6 → 7**: migration weighs household budgets. The config gains `migration`, the
  regional labour pool `connections.regionalLabor` and the prices `schoolShortfall`,
  `healthcareShortfall` and `recreationValue`, and stats gain `inboundCommuters`, all at their
  defaults.
- **Version 5 → 6**: money becomes whole centavos. Every balance and ledger entry is converted
  with `toCentavos`, rounded half to even, so the world's money moves by under a centavo per
  account.
- **Version 4 → 5**: the save gains `populationFlows`, a ledger of births, deaths, arrivals,
  departures and evictions for the current and previous month, both empty; the world books
  flows from its next change.
- **Version 3 → 4**: the config gains `roadMaxClimb` (2 m) and `reclaimedWaterDepth` (4 m), at
  their defaults.
- **Version 2 → 3**: elevation gains units. The save's unitless 0–255 noise is rescaled to a
  4–35 m relief at the default 2 m step, water stays water, and every body of water that
  reaches the map's edge becomes sea at 0 m. The config gains `elevationStep` and the prices
  `earthworks` and `reclamation`, at their defaults. The save keeps its own map.
- **Version 1 → 2**: a version 1 save charged every resident a flat rent (`prices.rent`) and a flat consumption
  (`prices.consumption`). The migration takes the default `rentPerSquareMeter`, since a
  per-resident rent has no per-m² equivalent, drops the consumption price, since households now
  spend from their income, and keeps every other price. It then continues through each later
  version.

## Default world

`DEFAULT_CONFIG` (`world.ts`): seed `civitas`, a 128 × 96 map (a new game takes its map from
`mapSize` instead) of 10 m tiles (1.28 km × 0.96 km),
one-hour ticks, 2 m elevation steps, a 2 m road climb limit, 600 kW and 200 m³ a day of regional imports, 120 regional jobs, 40 regional workers and an export
market for 400 industrial jobs.
