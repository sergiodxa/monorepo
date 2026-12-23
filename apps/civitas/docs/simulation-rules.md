# Simulation rules

Every rule the engine applies, with its schedule, inputs, outputs and formulas. Constants named
here live beside the system that uses them; prices and connection capacities live in
`DEFAULT_CONFIG` (`world.ts`) and can be overridden per world.

## Units

| Quantity        | Unit                                                                                  | Example                                    |
| --------------- | ------------------------------------------------------------------------------------- | ------------------------------------------ |
| Time            | minutes since the founding                                                            | `world.data.time`                          |
| Distance        | tiles, each `tileSizeMeters` (10 m) wide                                              | a 3 × 3 apartment block is 30 m × 30 m     |
| Elevation       | metres above sea level, in steps of `elevationStep` (2 m)                             | the pampa plateau lies at 20–35 m          |
| Electricity     | kW of average load; metered in kWh                                                    | a house draws 0.9 kW                       |
| Water           | m³ a day; metered in m³                                                               | a house draws 1.2 m³ a day                 |
| Housing         | residents, in dwellings of a floor area                                               | a house holds 6 in 2 dwellings of 110 m²   |
| Jobs            | positions                                                                             | a factory offers 60                        |
| Public services | people served                                                                         | a school seats 300, a clinic serves 600    |
| Money           | balances, transfers and ledgers in whole centavos; prices and costs in currency units | a month's wage is 1,500 (150,000 centavos) |

## Calendar

`calendar.ts`: a 60-minute hour, 24-hour day, 7-day week, 30-day month and 12-month year
(360 days). Every month has the same length, so monthly systems land on exact multiples of the
daily ones. The founding is year 1, month 1, day 1, 00:00; `formatCalendar` writes
`Y3 M04 D12 08:00`.

A tick advances `minutesPerTick` (60 by default), which must divide 60 (`TICK_LENGTHS`):
1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30 or 60. The host runs one simulated hour per 250 ms at
speed 1, so a month takes three minutes and a year 36 minutes; speed 4 runs a year in about 34
seconds.

## Order and intervals

Each tick runs its due events, then five phases in order: **declare**, **allocate**, **settle**,
**respond** and **publish** (`PHASES` in `system.ts`). Within a phase, every system whose
interval divides the clock and that takes part in the phase runs, in `SYSTEMS` order. A system
gives its work per phase, `phases: { allocate({ world }) { … } }`
([ADR-025](../../../docs/adr/civitas/ADR-025-system-ownership-and-tick-phases.md)).

| Phase    | Work                             | Systems                                                                                                                                     |
| -------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| declare  | post requests to owners          | hydrology, travel, migration, demographics, healthcare (urgent-care deaths)                                                                 |
| allocate | owners allocate supply to demand | climate, utilities, census, traffic, education, healthcare                                                                                  |
| settle   | money moves                      | hazards, healthcare (care billing), region, public-finance, economy, extraction, environment, neighbourhoods, leasing, reliability, renewal |
| respond  | react to what was allocated      | development, opinion, legislature, governance                                                                                               |
| publish  | record and emit                  | history                                                                                                                                     |

A system reaches another part of the state through `ctx.request(owner, request)`, which the
owner resolves at once, in posting order, and answers. Two owners exist (`OWNERS` in
`engine.ts`): `construction` checks sites and places buildings, charging the actor, and
`population` adds and removes people by profile, ages the cohorts and closes the month.
Commands outside a tick call `owner.resolve(world, …)` directly.

Systems in `SYSTEMS` order:

| #   | System           | Interval                           | Reads                                                              | Writes                                                                               |
| --- | ---------------- | ---------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| 1   | `climate`        | month                              | the climate normals, the weather setting                           | `weather`                                                                            |
| 2   | `hazards`        | day (draws on a month's first day) | weather, elevation, terrain, the hazard settings                   | `flooded` on buildings; flood damage through `condition`                             |
| 3   | `hydrology`      | month                              | rain, open ground, water delivered, wells                          | `aquifers`, `river`                                                                  |
| 4   | `travel`         | hour, in a large city              | a snapshot of the road segments' costs                             | `travel`: the districts measured so far and the last finished table                  |
| 5   | `utilities`      | hour                               | buildings, roads, capacities                                       | building network and service, meter, stats                                           |
| 6   | `migration`      | week                               | stats, housing, home quality, income tax                           | people through `population`, migrant savings                                         |
| 7   | `demographics`   | month                              | cohorts, housing                                                   | people through `population`                                                          |
| 8   | `census`         | day                                | cohorts, building efficiency                                       | residents and workers per building, stats                                            |
| 9   | `traffic`        | week; hour in a large city         | commuters, district travel times, road designs                     | `flow` on road segments                                                              |
| 10  | `education`      | day                                | cohorts, qualifications, school staffing                           | `stats.education`; qualifications through `population`                               |
| 11  | `healthcare`     | day                                | cohorts, clinic staffing                                           | `stats.healthcare`; urgent-care deaths through `population`                          |
| 12  | `development`    | day                                | stats, zoning, roads, headroom                                     | demand; buildings through `construction`                                             |
| 13  | `region`         | month                              | the scenario's aggregate cities, tax rates                         | `aggregates`                                                                         |
| 14  | `public-finance` | month                              | loans, account inflows                                             | interest and principal transfers, `debt`                                             |
| 15  | `economy`        | month                              | workers, residents, closed meter, tax rates, tariff policies       | every monthly transfer, ledger                                                       |
| 16  | `opinion`        | month                              | incomes, jobs, rents, service levels, tax collected, power holders | `opinion`                                                                            |
| 17  | `extraction`     | day                                | extractors, their power service, deposits, prices                  | `deposits`; margins to owners                                                        |
| 18  | `environment`    | day                                | buildings' emissions, fuel burned, traffic flows                   | `stats.exposure`                                                                     |
| 19  | `neighbourhoods` | month                              | residents and workers per building, avenues, highways and water    | `neighbourhoods`                                                                     |
| 20  | `legislature`    | week                               | pending bills, approval, chambers                                  | `bills`, `chambers` (seats after elections), and what a passed bill's command writes |
| 21  | `governance`     | month                              | treasuries, ledger, utility bills, wages                           | tax rates and policies of simulated governments, `governance`                        |
| 22  | `leasing`        | month                              | leases, settings                                                   | ground rent, premium instalments and renewals through `land`                         |
| 23  | `reliability`    | month                              | conditions, settings                                               | `outage` on buildings, repairs; wear and restored condition through `condition`      |
| 24  | `renewal`        | month                              | government buildings, technologies, tariffs, `asset-renewal`       | renovations through `construction`                                                   |
| 25  | `history`        | month                              | stats, population flows, ledger, balances                          | one monthly record in `history`                                                      |

Births, deaths and moves run before the census, so the census counts the people of the tick it
runs in, and the economy bills rent and wages on homes and jobs as they stand that day.
Development responds after the economy has settled, so it builds with the month's money
already moved.
Migration reads the previous day's census.

One event type exists: `construction-complete`, scheduled when construction starts, which turns
the building's status to `operating`.

### State ownership

Each `System` declares `owns`: the state it alone writes, as dotted paths into the saved world,
where `*` matches any record key. `ownership.test.ts` fails when a system writes state it does
not own; money moves only through `world.transfer`, and a handler may also write the state
of an owner it requested. Building fields stay on `Building`, owned by path.

| System                                            | `owns`                                                                                                                                                                                                        |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `utilities`                                       | `buildings.*.network`, `buildings.*.connected`, `buildings.*.service`, `stats.electricity`, `stats.water`, `meter`                                                                                            |
| `climate`                                         | `weather`                                                                                                                                                                                                     |
| `hydrology`                                       | `aquifers`, `river`                                                                                                                                                                                           |
| `census`                                          | `buildings.*.residents`, `buildings.*.workers`, and the people and jobs figures in `stats` (`population`, `housingCapacity`, `laborForce`, `jobs`, `employed`, `commuters`, `inboundCommuters`, `unemployed`) |
| `traffic`                                         | `roads.segments.*.flow`, `stats.commuteCarKm`                                                                                                                                                                 |
| `education`                                       | `stats.education`, `schools`                                                                                                                                                                                  |
| `healthcare`                                      | `stats.healthcare`, `advances`                                                                                                                                                                                |
| `development`                                     | `stats.demand`                                                                                                                                                                                                |
| `region`                                          | `aggregates`                                                                                                                                                                                                  |
| `public-finance`                                  | `debt`, `agreements`                                                                                                                                                                                          |
| `economy`                                         | `ledger`                                                                                                                                                                                                      |
| `opinion`                                         | `opinion`                                                                                                                                                                                                     |
| `extraction`                                      | `deposits`                                                                                                                                                                                                    |
| `environment`                                     | `stats.exposure`                                                                                                                                                                                              |
| `legislature`                                     | `bills`, `chambers`                                                                                                                                                                                           |
| `governance`                                      | `governance`, `governments.*.taxRates`, `governments.*.policies`                                                                                                                                              |
| `reliability`                                     | `buildings.*.outage`                                                                                                                                                                                          |
| `history`                                         | `history`                                                                                                                                                                                                     |
| `construction` (owner)                            | `buildings`, `events`, `nextId`, `nextEventSeq`, `layers`                                                                                                                                                     |
| `condition` (owner)                               | `buildings.*.condition`, `roads.segments.*.condition`: `wear` sets the rate (a new asset starts full), `restore` sets a repair's value, `damage` records the cause as `condition.damage = { cause, at }`      |
| `land` (owner)                                    | `parcels`, `nextId`, `buildings.*.owner`                                                                                                                                                                      |
| `population` (owner)                              | `population`, `populationFlows`                                                                                                                                                                               |
| `providers` (owner)                               | `providers`                                                                                                                                                                                                   |
| `hazards`                                         | `buildings.*.flooded`, `floods`                                                                                                                                                                               |
| `migration`, `demographics`, `leasing`, `renewal` | nothing: they request changes from owners                                                                                                                                                                     |

Who writes each piece of state, systems and the rest of the engine together. Every other
reader only reads it.

| State                                                                     | Written by                                                                                                                    |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `building.network`, `connected`, `service`                                | `utilities`                                                                                                                   |
| `building.residents`, `workers`                                           | `census`                                                                                                                      |
| `building.status`, `completesAt`, new buildings, events, ids, tile layers | `construction`, for commands and `development`                                                                                |
| `stats.electricity`, `stats.water`                                        | `utilities`                                                                                                                   |
| `stats.demand`                                                            | `development`                                                                                                                 |
| every other `stats` field                                                 | `census`                                                                                                                      |
| `meter.current`, `meter.closed`                                           | `utilities` accumulates into `current` and closes it on the tick a month ends; `economy` bills `closed`                       |
| cohorts                                                                   | `population`, at the request of `migration`, `demographics` and `demolish`                                                    |
| account balances, `ledger.current`                                        | `world.transfer`, called by commands, `development`, `migration` and `economy`                                                |
| `ledger.previous`                                                         | `economy`                                                                                                                     |
| `history`                                                                 | `history`                                                                                                                     |
| each diagnostics record (runtime only)                                    | the system it describes, through `world.report`                                                                               |
| `stats.commuters`, `stats.inboundCommuters`                               | `census`                                                                                                                      |
| `populationFlows`                                                         | `population`, which also closes the month at `demographics`' request                                                          |
| `providers`                                                               | the `providers` owner, and `contract-provider`                                                                                |
| `taxRates`, `levies`                                                      | `set-tax-rate` sets a rate for a kind the government levies; `levies` comes from the scenario and the `taxAssignment` setting |

### Systems at different frequencies

Dependencies between systems resolve deterministically by order and alignment: every system
runs at the first tick on or after a multiple of its interval, in the fixed `SYSTEMS` order, and
reads whatever the systems before it wrote most recently. A daily census therefore reads the
service levels the hourly utilities wrote and the cohorts that migration and demographics
changed that same tick, and the monthly economy bills the meter period utilities closed. A slower system's output stays in place until its
next run, so a faster system reads a value up to one interval old.

## Efficiency

`indicators.ts`. A building's **efficiency** is 0 unless it is operating and **connected**
(beside the road component the regional highway enters through). Otherwise it is the lower of
its electricity and water service, counting a utility it does not use as 1. Effective jobs are
`floor(jobs × efficiency)`; public service capacity is `capacity × efficiency`. Housing capacity
counts every operating, connected home in full: an outage changes who wants to live there, not
how many fit.

**Water rationing** (`water-rationing.ts`): a workplace that draws water counts, in place of the
hour's water service, the share of its jobs that rationing leaves open. When the mains fall
short, the workplaces drawing the most water per job close jobs first, enough to cover what
workplaces lack, by at most 1/180 of their jobs a day, so a full closure takes six months; jobs
reopen within a month once the water is back. Residents complain through approval first, then
jobs thin out, then people leave. A workplace off every water line works at the service it gets.

## Climate (monthly)

The `climate` system runs first as each month begins and draws that month's `weather` from
the scenario's monthly normals on the `climate` stream: temperature, rainfall (lognormal),
sunshine and wind around the Buenos Aires normals (about 1,260 mm of rain a year), with dry and
warm spells that persist from month to month
([ADR-036](../../../docs/adr/civitas/ADR-036-seasonal-climate-and-water-sources.md), step 1). With the `weather`
setting at `steady` (Relaxed and Sandbox) every month is its normal.

The weather acts on play:

- **Solar farms** (capability `sunlight`) produce with the month's sunshine against its yearly
  normal, so their rated output is the yearly average: more in summer, less in winter.
- **Cooling**: houses, apartments, shops, offices, mixed-use buildings and clinics (capability
  `cooling`) draw extra power for each °C the month's mean temperature is above 24 °C.
- **Water**: residents use 5 L more a day for each °C above 18 °C.

## Water sources (monthly)

Water producers draw from a source, `waterSource` on the type
([ADR-036](../../../docs/adr/civitas/ADR-036-seasonal-climate-and-water-sources.md)):

- **Aquifers**: two lie under the map, the shallow unconfined Pampeano and the deep confined
  Puelche (`world.data.aquifers`). The `hydrology` system runs monthly in the declare phase,
  before the climate draws the new month: it recharges them from rain on open ground, weighted by
  its soil's infiltration (sand 0.30, loess 0.12, wet clay 0.03), and
  leaking mains (25% of the water delivered), drains them to the river and the estuary, and
  draws the deep one down by what wells pumped. In new games the Puelche also refills from beyond
  the map, at 500 m² a day of transmissivity over the 5 km to where its level holds, so sustained
  pumping settles at a lower level rather than running dry; saved games keep their aquifers as
  they were.
- **Wells** pump from the deep aquifer, need more power as its head falls, and yield nothing
  once it is drawn down to their screen: a well gives 80 m³ a day, and a well field (`wellField`:
  4×4, 250,000 over 120 days, 3,000 a month, 2 staff, 25 kW) gives 1,000 m³ a day and stands
  anywhere. The groundwater view and the inspector's water-table row show the depth to the
  aquifer wells pump, with a faint band for water 20–40 m down.
- **Well yield** (new games, `config.groundwater`): each 250 m patch gives wells a share of their
  capacity drawn from the seed, 40–100% inland, thinning to half at the shore over the last
  1.5 km and never below 25% on land; a well yields its capacity × the share at its centre × what
  the aquifer's level allows, and saved games yield in full everywhere. The groundwater view
  colours land by that share, bluer where richer, and the inspector shows it as "Wells yield".
  `wellOptions(world, government)` offers every well type `near` the homes (the highway's end
  before anyone lives in town) and on the `richest` ground within the limits, with its yield,
  construction, joining lines, monthly upkeep, wages and pumping power, and ten-year cost,
  cheapest a m³ over ten years first; placing it at its site with `connect: true` takes it. On
  the poorest ground a new town's first well costs under 5% of its starting treasury.
- **Crowded wells** (new games): within 1 km a neighbour lowers a well's water by
  Q ÷ (2π × 500) × ln(1,000 ÷ r), counting wells at least 30 m apart, which costs lift power and,
  once the local level nears the full-yield depth, yield; a 1,000 m³-a-day field lowers it about
  0.7 m at 100 m. In every game the utilities advisor raises `utilities.groundwater-falling`
  (`fall` in m, `years` until wells give less, 0 while the level holds) once pumping outruns the
  refill by 0.25 m a year with the water 1 m down, or once it is 5 m below its rest; severe once
  wells give less or will within 5 years.
- **Nitrate and salt** (new games): cesspit nitrogen reaches the water table as nitrate (× 4.43),
  and so does rain through open dumps, 30% soaking through at 0.1 kg of nitrogen a m³; landfills
  send none. It moves slowly from the shallow aquifer to the deep one wells pump, and a well's
  upkeep rises with it: × 1 up to 25 mg/L, × 1.4 at 50 and × 2 from 100. Within 2 km of the coast,
  once a well's local level falls below the estuary's + 2 m, salt raises its upkeep up to × 3, at
  its worst at the shore 7 m lower and fading to nothing 2 km inland. A well's card shows the
  treatment cost, its nitrate with the main source (cesspits or open dumps) and the salt.
- **Intakes** (the water pump): beside the sea one draws from the estuary without limit; beside
  the river, intakes share 30% of the river's flow (`world.data.river`), which follows the last
  month's rain.
- **Estuary water plants** ([ADR-059](../../../docs/adr/civitas/ADR-059-bulk-water-sources.md))
  stand on a coastal site and draw from the estuary, so a dry month never cuts them. They are
  large works (`scale: "major"`), listed apart from everyday buildings:

  | Plant                  | m³ a day | Cost  | Build time | Size  | Payback at 80% use |
  | ---------------------- | -------- | ----- | ---------- | ----- | ------------------ |
  | Starter module         | 10,000   | 13 M  | 6 months   | 4×4   | 3.7 years          |
  | Small plant            | 25,000   | 25 M  | 1 year     | 6×6   | 2.8 years          |
  | Large plant            | 250,000  | 137 M | 2 years    | 16×16 | 1.5 years          |
  | Waterworks, first half | 500,000  | 200 M | 2 years    | 30×30 | —                  |

  The first half upgrades to the full waterworks for another 200 M: it keeps supplying while the
  second half is built, and two years later delivers 1,000,000 m³ a day, paying back the whole
  works in 1.1 years. The full works cannot be placed new. Plants draw 0.4 kWh a m³ from the
  grid, their upkeep covers running at 80% use, and one trunk main carries a large plant's
  output. River pumps and wells stay the cheap start.

- **Aqueducts** ([ADR-059](../../../docs/adr/civitas/ADR-059-bulk-water-sources.md)): a city
  buys bulk water from the province holding most of the land along the map's edge (the
  government above it when the city fills the map) through a `bulk-water` agreement of 50,000
  or 200,000 m³ a day for 1 to 30 years, at 0.60 per m³ delivered, billed monthly as
  `bulk-water` for what its stations drew; it holds or asks for one at a time
  (`invalid-agreement` otherwise). The water arrives at an aqueduct reception station (4×4,
  50,000 m³ a day, or a large one of 200,000), whose price includes a trunk main buried from the
  map's nearest edge at 1,200 or 3,000 a metre plus right of way, shown in the preview as
  `trunk: { length, cost }`. A station supplies only while the agreement is in force, up to the
  agreed volume, after the city's own sources and before the regional import, and a dry month
  cuts deliveries by up to 20%. Choosing a station opens the panel that asks for the agreement
  and shows the seller's answer.

- **River reservoirs** (`build-reservoir`, [ADR-059](../../../docs/adr/civitas/ADR-059-bulk-water-sources.md)): a government marks out
  land beside the river (not the sea or open water), and an embankment rings it, holding water
  4 m above its lowest ground. It costs 6 per m³ it holds (70 ha holding 2 M m³ costs about
  12 M), takes two years and 5,000 a month in upkeep, and must hold at least 100,000 m³ on at
  most 20,000 tiles (200 ha). `surveyReservoir` reports before building what it holds, costs and
  releases a day through a dry season, and every building, road and line it would drown; the
  build is refused with `floods-homes` while homes are among them, until the command carries
  `floodHomes: true`. Each month, when river pumps want more than the river allows, reservoirs
  release what they hold, no faster than a full basin over 90 days, raising the pumps'
  allowance; otherwise they refill from what the pumps leave plus a tenth of the river's flow.

Open ground is counted by scanning the map once a month, and wells' draw reaches the aquifer a
month later. Why? names the river (`utility.river`) once river intakes could take 70% of what it allows in a dry month (or this month, when that is less), so the warning holds in wet months too.

**Firm supply** (`water-sources.ts`): developers plan new buildings on the water a dry month
delivers. River intakes count for their share of the river's firm allowance plus every working
reservoir's dry-season release (`firmRiver`), what it allows with
half its driest normal month's rain (about 2,340 m³ a day on the default river), wells for what
the aquifer yields today, and estuary intakes in full. A city on river water alone stops growing
near 8,600 residents on the default river until the player adds wells, an estuary intake, an
estuary water plant or an aqueduct. The hourly supply
still follows the month's river, so a wet month delivers more and rationing covers a month drier
than planned. Once buildings commit 80% of that firm supply, Why? warns that growth will soon stop
(`development.water-near`), until developers stop for lack of water.

## Sanitation

Under `sanitation: modelled` (Realistic and Relaxed; Sandbox and saves before version 62 play
`off`) a town starts on cesspits and nothing about sanitation costs anything until the player
builds the first outfall. From then on every new street lays a sewer main too, for 12 a metre
more, and `sewer-neighbourhood` lays sewers under every unsewered street of a neighbourhood, or
of the whole city when it names none (`no-outfall` before the first outfall, `nothing-to-sewer`
when every street has one). It also lays the shortest run along unsewered roads inside the
limits, highways included, that joins those streets to the sewers already laid, priced the
same, and is refused with `sewer-unjoined` when no road joins them; each offer reports whether
it is `joined` and how many lots wait for a sewer there (`waiting`). A work placed where no sewer reaches can lay one from the nearest
sewer, or the nearest street, with `connect: true`.

| Work                                   | Treats m³ a day | Residents served | Build   | Removes (BOD, nitrogen) | Site              |
| -------------------------------------- | --------------- | ---------------- | ------- | ----------------------- | ----------------- |
| Sewage outfall                         | discharges only | —                | 60,000  | —                       | beside water      |
| Sewage lagoons                         | 1,250           | 5,000            | 350,000 | 80%, 20%                | slope at most 2 m |
| Sewage treatment plant, small          | 5,000           | 20,000           | 6 M     | 90%, 30%                |                   |
| Sewage treatment plant                 | 50,000          | 200,000          | 50 M    | 90%, 30%                | major work        |
| Sewage treatment plant, large          | 250,000         | 1,000,000        | 240 M   | 90%, 30%                | major work        |
| Pretreatment works and estuary outfall | 1,000,000       | 4,000,000        | 400 M   | 30%, 5%                 | coast, major work |

A resident makes 0.25 m³ of sewage a day. Once a game day, when the page asks with a `sewerage`
request, each sewer network sends what it collects to its works up to their capacity and the
rest out untreated; a building on a cesspit is served for the share the ground soaks away.
**Sewers needed** (`sewerRequirement`): under `dense` a new home that would take the hectare
around its lot past 150 residents needs a sewer reaching the lot, and under `everywhere` every
zoned building does; standing buildings keep working whatever the setting. On a day developers
pass lots over for want of a sewer and start nothing in that zone that needs one, Why? says how
many lots wait and where most of them are (`development.sewer-needed`), and the planning
advisor raises `planning.waiting-for-sewer`. Realistic plays `dense` and Relaxed `nowhere`; under
`nowhere` about a third of cesspit buildings overflow.

**Works pay for their land** (new games, `worksPayLand` in the config; saved games keep their
rules): lagoons and every treatment plant pay for their site like a parcel the city buys, the
nearest home's rent capitalised at 8% at raw land's 25% share × min(1, population ÷ 8,000),
halving every km from that home, at least 1 a m²; a placement preview reports it as `land`. In
a city of 90,000 the edge costs about 92 a m², so a plant wins beside the city and lagoons 1–2 km
out or in a small town. Lagoons smell: homes lose 15% and shops 5% at the site, fading to nothing
at 500 m (`lagoons`). The sewer offers list `works`, a treatment work for each site about 1 km and
2 km from the lowest outfall away from the homes, with its capacity and its construction, land,
main and total cost, monthly cost and ten-year cost (`tenYears`, total + 120 months).
A game without sanitation takes it up with `start-sanitation` (the infrastructure power;
`sanitation-already-on` when it plays already): for a year after (`sanitationGrace`) no lot
waits for a sewer and overflowing cesspits raise no care need, the year the city has to build an
outfall and its first sewers. Placing a building that needs the water's edge snaps the pointer
to the nearest valid shore spot within 2 tiles; commands stay exact.

**Homes below the outfall**: sewage runs only downhill, so a sewered home lower than its
outfall backs up. The monthly reading counts them (`belowOutfall`: homes, their residents and the
neighbourhood with most) and the utilities advisor raises `utilities.sewage-below-outfall`,
severe from 50 homes. A sewage lift station (200,000, 3,000 a month, 2 staff, 60 kW, lifting
30,000 m³ a day) pumps a low sewer up to the outfall: the sewer offers carry `lifts` by
neighbourhood `{ homes, people, site, cost }`, placing `liftStation` at `site` takes one, and
each offer counts the homes it would leave below the lowest outfall (`below`). An outfall's
preview warns when it would stand above homes and the city has no lower outfall
(`command.outfall-above-homes`).

**Overflowing cesspits**: at noon on each month's first day `stats.sanitation` records residents
sewered and on cesspits, those living beside an overflowing cesspit weighted by the share it
spills (`overflowing`), the neighbourhood with most of them (`worst`) and the m³ a day reaching
the water untreated (`untreated`). The next month's care need rises with the share
overflowing, by up to 10% for clinic visits, 5% for emergencies and tests and 2.5% for hospital
beds. From 50 such residents the environment advisor raises `environment.cesspits-overflow`,
severe once they are a twentieth of everyone draining.

An outfall may stand on the province's shore, paying right of way like a trunk main, and records
an `outfall` agreement with the province, answered `nowhere-else-to-drain`. Nitrate in wells and
storm drains come in later steps.

**River quality**: the river keeps its oxygen demand (BOD, mg/L) in 100 m stretches from where it
enters the map to the sea, saved as `riverQuality`. Each day at noon what the city's outfalls on
the river discharge mixes along it, 30% in the stretch it reaches, a falling share over the next
five and 10% over the two upstream that the tide carries back; the current breaks down part of
the city's addition on the way, and a fifth settles on the bed, which gives it back over years
(half in three). No stretch stands more than 1.6 times a neighbour (`NEIGHBOUR_RATIO`), so the
river passes through every grade, read smoothly between stretches (`riverBodAt`). Water enters at
2 mg/L; a stretch is good to 3, fair to 6, poor to 12 and foul beyond. Outfalls on the sea leave
the river as it is. The monthly reading adds what sewers collect (`collected`), what full works
send out raw (`overloaded`) and the worst stretch (`river`), and raises
`environment.river-dirty` (poor, severe once foul) and `utilities.treatment-full` (severe once
half of what sewers collect goes out raw).

Upstream towns (new games): the river enters carrying the sewage of the region's towns to the
south, each sending a share that falls to 1/e over 15 km, at 0.06 kg of oxygen demand per
resident a day, half of it treated to begin with and treatment removing 90%; on the Buenos Aires
map it comes in fair over a year and poor in dry months. Saved games keep it entering clean. The
river report's `upstream` gives the incoming mg/L, the upstream residents, the share treated and
the works' cost. A river basin agreement
(`{ type: "propose-agreement", kind: "river-basin", share, years }`) has the province build
works costing 400 per upstream resident whose sewage reaches the river; the city pays `share`
of it monthly over 1–10 years. The province accepts from a 30% share once at most 5% of what the
city's sewers collect goes out raw, and the treated share then rises evenly to 95% while the
works go up. When the city adds under 1 mg/L to a poor river, the environment advisor raises
`environment.river-dirty-upstream`; `environment.cleaning-fouled` counts only the city's own
outfalls.

Cleaning the river: `dredge-river` takes a span of columns up to 1 km and costs 36,000 a 100 m
stretch, paid at once as capital spending (`river-dredging`); after 90 days it lifts 80% of the
load on those stretches' beds (refused for a span already being dredged or a game without river
quality). `dredgeOutlook(world, from, to)` gives its price and days, what it lifts and each
stretch's mg/L now and once settled, and when the city's outfalls would put back half of it
within five years, how soon and which outfall's neighbourhood adds most. A river aeration barge
(80,000, a month to build, 2,000 a month, 30 kW) on a bank takes a tenth of the city's added load
off each of the five stretches below it while powered, and a bank wetland (a hectare, 120,000,
six months to take hold, 300 a month) a quarter off the stretch beside it, counting as a park.
A cleaned stretch still blends into its neighbours. While a stretch is dredged or worked by a barge or wetland and
the city's outfalls alone would keep its water poor or worse on a clean bed, the environment
advisor raises `environment.cleaning-fouled`, naming the neighbourhood of the largest outfall
reaching it, severe when they keep it foul; the dredge outlook shows the same before paying
(`refouls`).

Rubbish: streets within 300 m of the river send it a thousandth of their residents' waste, and
waste waiting uncollected beside it washes in at a hundredth of the pile a day. The current
carries 3% of each stretch's rubbish to the next each day and the rest snags; a stretch reads
clean below 50 kg, littered from there and strewn from 1,000 kg (`rubbish` in the river report),
and strewn banks lose up to 5% for homes on the bank, fading out by 300 m. A rubbish barrier
(25,000, two weeks to build, 1,000 a month, 2 staff) on a bank lifts half the rubbish a day off
its own stretch and the two above it, in proportion to its staffing.

A clean river is also felt: residents within 300 m of it move the approval of the government
that runs the sewers (`Opinion.river`), up to +2 points if everyone lives on a good bank and down
to −4 by a foul one, scaled by how many live there and how close, and nil at 6 mg/L. A park or
bank wetland within 3 tiles of the river counts twice towards open space by a good river
(≤ 3 mg/L), fading to once at 6 mg/L.

What the river's water does along its banks:

- **Land**: a home on the bank is worth +17% by good water, +8% at 6 mg/L and −10% by foul
  water. "By the water" keeps its +12% for homes and +8% for commerce within 150 m only while the
  river reads good, shrinking to nothing once foul (`riverEdgeShare`), and "By the river"
  (`river`) adds up to +5% by good water and takes up to 10% by foul, fading out by 300 m
  (`riverWorth`). Within 40 m of an overflowing cesspit land loses up to 10% (`overflow`).
- **Care**: every neighbour within 300 m of the river needs up to 3% more care visits, starting
  above 6 mg/L, whole once foul and fading with distance; those whose home has no piped water
  drink from it and need up to 20% instead. Each counts only the larger of that and an
  overflowing cesspit's. The services advisor raises `services.river-drinkers` from 50 such
  residents, severe from 500 or once their water is foul.
- **River intakes** cost more to run the dirtier the water they draw: ×1 on good water, 1.15 at
  6 mg/L, 1.4 at 12 and ×2 from 24, smoothly between.

## Waste ([ADR-057](../../../docs/adr/civitas/ADR-057-waste-collection-and-disposal.md))

Under `waste: collected` (Realistic and Relaxed; Sandbox and saves before version 63 play `off`)
homes make about 0.6 kg of waste a resident a day, more in richer households, and workplaces
0.8 kg a job. A new game starts with the province collecting and burying all of it under a
`waste-collection` agreement, at 80 a tonne billed at each month's close (`waste-collection`).
The city takes over with buildings under the `urban-services` power:

| Building               | Build     | Upkeep a month     | Staff | Does                 |
| ---------------------- | --------- | ------------------ | ----- | -------------------- |
| Collection depot       | 600,000   | 6,000              | 14    | 4 trucks, 48 t a day |
| Large collection depot | 2,400,000 | 30,000             | 62    | 240 t a day          |
| Open dump              | 5,000     | 200                | 1     | holds 25,600 t       |
| Sanitary landfill      | 1,500,000 | 3,000 + 12 a tonne | 6     | holds 213,000 t      |

Each day trucks serve the districts nearest their depot first and unload at the landfill or dump
nearest it (`waste-disposal` records the landfill's 12 a tonne). While the regional agreement
holds, the province takes whatever the city's trucks leave; once the city ends it, uncollected
waste waits as its district's backlog. Why? reports districts whose waste waits
(`waste.backlog`, with the days of its own waste the worst one holds) and the planning advisor
raises `planning.waste-uncollected`, severe past a week; a site full or within a year of full at
today's intake raises `waste.site-filling` and `planning.site-filling`, severe when full. Saves
from before waste turn it on with `start-waste-collection`, which starts the regional service
with a month's grace; a city that ended the agreement sends it to ask the region back. Under
`truckWear: on` trucks drive the quickest early-morning roads between their depot, the districts
they serve and the landfill or plant, routed once a month; each pass wears the pavement like
1,000 cars and leaves the morning peak as it was, so a half-full avenue with 20 passes a day wears
about twice as fast.

What uncollected waste does is measured per district as days of its own waste waiting, and only
where the city collects its own:

- **Dirt** rises from nothing at 2 days to full at 14, moving a fifth of the way each day.
- **Burning**: past 7 days residents burn a fifth of the district's daily waste, 8 kg PM2.5 and
  3 kg NOx a tonne into the air at its centre.
- **Illness** follows the residents' share of dirt, a sixth of the way each month; children's
  primary visits and emergencies rise by up to 30%, adults' primary visits by up to 6%, and at
  full illness lost workdays rise by 1–2%.
- **Land value** gains three reasons: `dirty` (homes and shops in a dirty district up to −15%),
  `dump` (−20% homes and −10% shops, fading over 2 km) and `landfill` (−10% and −5%, over 3 km);
  a full site keeps half its effect, and an open dump also puts 1.5 kg PM2.5 and 0.5 kg NOx a
  day into the air.
- **Approval** gains a `waste` component, judged like the streets against regular collection
  with about three months' memory, at 0.6 of the streets' weight plus 0.25 × (1 − clean)², and
  held against whoever holds urban-services: a day's delay barely registers, while a city
  buried in its rubbish for months falls to an approval around a third.

A **sorting and recycling plant** (2,000,000, 8,000 a month, 30 staff, 150 t a day) takes the
trucks' loads before any landfill or dump. It sells a fifth as materials at 50 a tonne
(`recycling-sales`), pays 30 a tonne to sort (`waste-sorting`) and sends the rest on to its
nearest landfill or dump; with none it takes nothing. The share sorted adds up to 0.15 to the
waste component's satisfaction. At about 30–40 a tonne against 12–15 to bury it, recycling buys
approval and landfill life rather than savings.

A **waste-to-energy incinerator** (73,000,000 over two years, 150,000 a month, 60 staff, 10×10)
burns up to 400 t a day at 85 a tonne (`waste-burning`), taking what the sorting plants leave
ahead of any landfill. At full intake it supplies 9,200 kW to the grid (550 kWh a tonne) at no
fuel cost and puts 240 kg NOx and 8 kg PM2.5 a day into the air; its power and smoke follow what
the trucks bring, in 5% steps. A quarter of the weight goes on as ash to its nearest landfill or
dump, which it needs, sparing about 110,000 t of landfill a year at full intake. At about twice a landfill's cost a tonne once its power is valued, it pays
for a city of several hundred thousand short of land; the report adds `burned`.
For building cards the waste report gives each landfill and dump the tonnes it took on the last
day and a month's running cost at that intake, and each sorting plant and incinerator its intake
against capacity, monthly cost and the tonnes a day it keeps out of the landfill, with a plant's
monthly material sales and an incinerator's smoke and power.

## Street litter (monthly, [ADR-065](../../../docs/adr/civitas/ADR-065-street-litter.md))

Under `streetLitter: simulated`, each district's foot traffic (residents, half its workers, twice
the riders boarding at its stops) drops litter, settling towards how crowded it is (people over
people plus 8,000). Sweeping (`street-sweeping/none|basic|standard|intensive`) clears 0, ½, 1 or
1.4 of what an untaught city drops; bins (`litter-bins/few|enough|many`) change what is dropped
by 1.3, 1 or 0.85, and litter already there draws up to half again as much. Each month a
district moves 40% of the way to its level. Residents' habit cuts what they drop by up to 60%
or adds up to 60%; it moves halfway to its target in 5 years rising and 8 falling. The target is
one half, rising towards 0.85 with `litter-campaign/on` in proportion to children enrolled in
staffed schools, and lowered by up to 0.3 by the litter residents live among. Urban services pays
`street-sweeping` (a basic wage plus a fifth for every 1,500 people walking the city,
by level), `litter-bins` (400 a bin, one per 150 people walking, renewed every ten years) and
`litter-campaign` (4 per resident a year). Land value counts a third of a district's litter as
dirt where that is worse than its uncollected waste; approval judges the litter above uncollected
waste at a fifth of the streets' share. The report gives the costs, the habit and its target, and
the month the campaign will have saved more sweeping than it cost, what every level would cost, each district's crews and bins against what it needs, and each road segment's litter. From 15% litter, Why? names
the busiest street of the dirtiest district and its cause (`litter.dirty-street`) and the
planning advisor raises `planning.litter`, severe from 40%. A district follows the city's levels until `set-litter-level` gives it its own sweeping or bins
(null returns one to the city's); it takes effect at once, with no vote, and refuses a district
off the map, a level the city does not offer (`invalid-litter-level`) and a game without litter
(`litter-off`). Each district in the report carries its crews and bins against need, its levels,
whether they are its own, and every level's monthly cost for it.

## Hazards (daily)

The `hazards` system runs daily in the settle phase and draws storms and surges on each month's
first day
([ADR-038](../../../docs/adr/civitas/ADR-038-floods-and-hazards-as-seeded-events.md)):

- **Storms**: rain collects in low ground with no outlet. Paved and built ground sheds 90% of the
  rain, open ground 30%, and streets carry away 25 mm an hour. Flat ground drains as one
  surface and a flat-floored hollow ponds as one; a hollow filled to its pour point (`spillOf`)
  overflows into the hollow downhill, and water headed for the river or the sea leaves the map.
  Drainage is retraced in full once each time the ground changes.
- **Surges** flood all ground the sea reaches below the surge level; raised ground holds it
  back.
- **Damage**: anything under water loses 250 thousandths of condition per metre of depth,
  applied through the `condition` owner with `flood` or `surge` as the cause.
- **Closure**: a flooded building stops working for 7 days per metre of water, at least one day:
  it fills no jobs, its school or clinic serves no one, and a plant produces nothing.
  `Building.flooded` holds `{ until }`, the minute it reopens, and the daily run reopens it.

**Flood risk**: `floodRisk(world)` (`flood-risk.ts`) gives the depth a 10-year and a 100-year
storm or surge would leave on each tile, as `{ width, height, tenYear, hundredYear }` arrays
indexed by `y × width + x`. It is derived, never saved, rebuilt only after a tile or building
changes, and all zeros with hazards off.

The `hazards` setting at `off` (Sandbox) stops them, and `hazardFrequency: frequent` makes them
three times as common. The world keeps ten years of `floods` records (cause, magnitude, tiles,
deepest water, buildings with their depth, residents displaced), each also sent as a `flood`
change. Storm rain does not yet count in the month's weather.

## Utilities (hourly)

Electricity and water run in lines of their own, saved in `world.data.utilities`
([ADR-023](../../../docs/adr/civitas/ADR-023-utility-networks-of-their-own.md)). A building is served by a line that runs along its edge, so
demolishing a road leaves its lines and power on. A new street lays a distribution feeder and a
water main under it and adds their price to the street's (about 1.7 times the bare street),
unless the `street-utilities` policy over the builder is `by-hand`. `build-road` may name the
networks it lays in `lines`, and charges for those alone; a network whose setting is off is never
laid. Internet (`fibre`, `backbone-fibre`, in Mbps) and gas (`gas-main`, `gas-transmission`, in
m³ a day) are networks of their own, under the `internet` and `gas` settings, laid only by hand
or by naming them in `lines`; nothing draws on them yet. A building may not
stand on a line, and demolishing a tile that holds only lines removes them. Players also lay and
relay lines by hand (`build-line`, `upgrade-line`), and each line keeps its design.

1. Each building's `network` and `connected` are refreshed from the current lines.
2. For each utility, in the order electricity then water:
   - `supply[c]` = Σ production of operating buildings on component `c`. A water producer's
     output is scaled by its own electricity service, which is why electricity is solved first,
     and limited by its source ([Water sources](#water-sources-monthly)).
   - The component lines reach where the highway enters adds the full import capacity (600 kW,
     200 m³ a day).
   - `demand[c]` = Σ demand of operating buildings on `c`.
   - Supply flows through the lines: a shortest-loss tree grows from every source and re-routes
     around full lines in up to five rounds, so a meshed network goes around a full line. Line
     losses are drawn from plants and the import on top of what buildings receive.
   - Each building's service = `min(1, supply[c] / demand[c])`, short further where the line
     feeding it is over capacity, which leaves only the buildings beyond it short and is named
     by Why? (`utility.at-capacity`, which names the cheapest design that carries more, or
     `utility.at-largest` when the full line is already the largest); 1 when `c` demands nothing; 0 without a line or before it
     operates.
   - `imported` = `min(capacity, max(0, demand[regional] − local production[regional]))`.
   - Electricity supplies run cheapest kWh first, the regional import ranked by its price among
     them: solar, gas plants and grid contracts, then diesel generators and the import in the
     order their kWh costs (today the import's 0.14 against diesel's about 0.23), so a cheaper
     supply idles the generators it can replace; generators on free fuel run before the import. A large work (`scale: "major"`) feeds every line along its edge, but each full line
     still limits what leaves it: ten street feeders, or one transmission line, carry 1 GW.
3. The meter's current period adds, per owning account, `need × service × hours` kWh and
   `need × service × hours / 24` m³, plus the imported volumes. On the tick a month ends,
   utilities closes the period into `meter.closed` with its month number, and the economy bills
   that closed period.

`stats.electricity` and `stats.water` report supply (production plus reachable import
capacity, less what a component's full lines strand), demand, production, imports and satisfaction (met over total demand). The utilities
report gives each component its `losses`, its `full` lines and its `bridges`, the lines whose
failure would cut buildings off; `crossings(world, network)` lists where two governments' lines
meet and what each junction could carry.

| Line design           | Capacity           | Loss per km |
| --------------------- | ------------------ | ----------- |
| feeder                | 100,000 kW         | 1%          |
| transmission line     | 1,000,000 kW       | 0.2%        |
| water main            | 30,000 m³ a day    | 0.5%        |
| trunk main            | 300,000 m³ a day   | 0.2%        |
| sewer main            | 30,000 m³ a day    | 0           |
| storm drain           | 60,000 m³ a day    | 0           |
| fibre                 | 100,000 Mbps       | 0           |
| backbone fibre        | 10,000,000 Mbps    | 0           |
| gas main              | 60,000 m³ a day    | 0.1%        |
| gas transmission main | 2,000,000 m³ a day | 0.05%       |

Lines laid under streets carry a city of about 100,000 residents; trunk lines serve larger ones.

## Census (daily)

1. Residents (the cohorts' total) are spread over operating, connected homes in proportion to
   their housing, by largest remainder, so each building's `residents` sum exactly to the total.
2. **Labour force** = Σ cohort × participation (0.45 for 15–24, 0.82 for 25–44, 0.72 for 45–64,
   0.08 for 65–79), rounded down.
3. **Jobs** = Σ open positions. A building's open positions are its effective jobs, except for
   shops in a building that also holds homes (mixed use): those open only as far as spending
   supports them. Spending supports `floor(residents × 0.12)` retail jobs; the jobs at dedicated
   commercial buildings take their share first, and the rest is spread over those shops in
   proportion to their effective jobs. A new mixed-use block can be fully lived in while its
   shop floor stands empty, and vacant shop space counts as no jobs.
4. **Employed** = `min(labour force, jobs)`, spread over buildings in proportion to their open
   positions into `workers`.
5. **Commuters** = `min(labour force − employed, regionalJobs)` (120 by default), residents
   working outside the city. **Inbound commuters** = `min(regionalLabor, jobs − employed)` (40
   by default), regional workers filling the jobs residents leave open; residents are hired
   first, and both are spread over buildings as `workers`. **Unemployed** = the rest.

## Traffic (weekly, hourly in a large city)

Once a week the `traffic` system loads the morning peak onto the roads
([ADR-020](../../../docs/adr/civitas/ADR-020-accessibility-trip-demand-and-congested-assignment.md)). Commuters are spread over
job districts by a gravity model; 60% of them drive, a quarter of those in the peak hour, and
their cars are assigned to road segments (`flow`) with a volume-delay curve, so busy roads take
longer to cross. District travel times use those congested minutes. Each district's commute is also measured one way door to door: drivers count
their congested minutes plus 5 to reach and park the car, bus riders their walks, wait and ride,
and those who walk or cycle travel at 12 km/h; the minutes jams add are kept apart, from every
route's minutes on empty roads.

- **Endpoints**: each commute starts at the junction beside the home it leaves and ends at the
  one beside the workplace, a district's trips split over its buildings by residents and by
  workers, so trips within one district load its streets too.
- **Car-km**: `stats.commuteCarKm` is a month of commuting car vehicle-km on the map, both
  ways over 22 working days, scaled from the peak hour's assigned trips, with regional commutes
  counted up to the highway entry. It is absent until the first weekly assignment.
- **Regional commuters**: residents who work in the region drive to the highway entry, and
  commuters from the region drive from it to the jobs they fill. Local commutes are matched to
  the jobs left once inbound commuters are counted.
- **Large cities** ([ADR-056](../../../docs/adr/civitas/ADR-056-traffic-and-travel-times-for-large-cities.md)): from 20,000 residents a city assigns the peak hour by junction
  over the week. Each district's far trips leave from one junction on its main road, each home
  reaches it by its own shortest streets, and trips within a district route exactly. Every hour
  routes an even share of the districts, and the week's flows publish when the next week begins,
  so flows follow a road change over about a month while travel times follow it at once. A city
  returns to the weekly assignment only below 15,000 residents. Car-km is measured from route
  lengths, within about 5% of the exact assignment. Saves keep the week under way.
- **Travel times in a large city**: once the districts times road nodes pass two million, the
  `travel` system measures district travel times from a saved snapshot of every segment's cost
  (`travel`), about 100,000 road-node visits' worth of districts an hour. Readers keep the last
  finished table until the next is complete. A network that changes size before half the
  districts are measured restarts from a fresh snapshot, and loading rebuilds the table from the
  snapshot. A smaller city measures every district at once, when an input changes.

## Bus lines ([ADR-062](../../../docs/adr/civitas/ADR-062-city-bus-lines.md))

A government with the transportation power builds a bus depot and draws lines
(`create-bus-line` with the road junctions to pass through and the buses an hour each way at the
peak, 1 to 20; `edit-bus-line`, `remove-bus-line`). A line runs along the fastest roads through
those junctions with a stop about every 400 m, and without a named depot goes to the city's
depot with the most free berths. Its buses, spares included, are bought when it is drawn and
sold back for a quarter of their price when it is removed or an edit leaves it needing fewer; the
command result names the money back (`refund`). Lines are numbered in the order they
are built ("la 7") and the player may name them. A preview reports the route, stops, buses,
purchase, monthly cost (crew and staff, fuel, maintenance, renewal), expected riders and fares,
the subsidy left, how full the buses would run (`load`) and the stretches traffic slows.

Under `transitRiders: everyone` the 40% of commuters without a car also take the bus when its
minutes beat their own way, half walking at 4.8 km/h and half cycling at 15; `commuteMinutes` rows
gain `noBus`, the share whose trip no line serves. Each week drivers between two districts weigh the bus, walking, waiting, riding, changing and
the fare, against the car's time and running cost. Those who switch leave the roads while every
bus still takes road space, so an empty line adds traffic; fewer cars mean less congestion, fuel
and road wear, and land prices follow the cheaper commute. Each month the city pays every line's
costs (`transit-wages`, `transit-fuel`, `transit-maintenance` for 0.2 a bus-km in repairs plus
0.35 in insurance, ticketing, cleaning and administration, `transit-vehicles`) and collects
its fares (`transit-fares`), one fare for the whole city under `transit-fares/flat` (`perTrip`,
0.6 by default; an average ride pays 0.8 of it, as children, students and pensioners ride
cheaper or free) or none under `transit-fares/free`. At the default fare a large network covers
about half its cost while busy lines pay their way. Riders a full line leaves behind drive or walk
instead. A preview of a line that would carry no one says why (`command.line-unused`): nobody
lives near its stops (`no-homes`), nobody works near them (`no-jobs`), it joins no homes to jobs
(`no-trips`) or every trip is quicker another way (`slower`). The worker suggests the next line worth
drawing (`suggest-bus-line`): the corridor between two districts no line joins where the most
driving would move to the bus, sized to the riders it would draw. A city without lines plays as
before.

## Education and healthcare (daily)

Two systems run after the census ([ADR-033](../../../docs/adr/civitas/ADR-033-providers-across-buildings-and-qualified-workforce.md) to
ADR-035, first slice). Migration reads their figures for the household budget's schooling and
healthcare shortfalls, so understaffing shows up in who moves.

**Education** owns `stats.education`:

- **Students** = everyone aged 5–14 plus 30% of 15–24.
- **Seats** = each school's seats × the share of its teaching positions (70% of its jobs) filled
  by working-age residents holding `teacher`. `enrolled` is the students allocated a seat
  they can reach (below).
- **The roll** (`school-roll.ts`) holds pupils grade by grade (primary 1–6, lower secondary
  1–3, upper secondary 1–3 by track), each grade counted by score band (`SCORE_EDGES`, cut at
  40–95). On the first day it runs, `seedRoll` seats each year of age's attending pupils.
- **Year end** (`yearEnd`): every grade learns by its instruction, the teacher-staffed share,
  then `progressGrade` applies the `grade-progression` policy: `strict`, `compensatory` (the
  rule when none is in force: pass 70, subject spread 8) or `automatic`. Remediation recovers
  30% of failing pupils, and 25% drop out once past the compulsory age of 18.
- **Moving on**: primary 1 takes in the attending 6-year-olds; primary graduates earn `primary`
  and enter lower secondary; lower-secondary finishers choose a track by `TRACK_CHOICE`
  (general 40%, humanities 15%, computing 10%, sciences 9%, biology 8%, each of the three
  technical tracks 6%) while room places last (below); upper-secondary graduates earn their
  track's qualification and leave. A score of 90 or more is honours.
- **Graduates** gain their qualifications through the `population` owner's `qualify` request
  once a year. `stats.education.exams` reports the results, and the invariant
  `exams-account-for-every-pupil` checks them. At year end, before the new results replace
  them, the old ones move to `stats.education.previousExams`; after the first year it holds the
  seed's results, with `sitting` 0.

**Healthcare** owns `stats.healthcare`:

- **Demand** = Σ cohort × weight (1.5, 0.7, 0.7, 0.9, 1.2, 2.5, 4 from youngest to oldest band).
- **Capacity** = each clinic's capacity × the share of its clinical positions (60% of its jobs)
  filled by residents holding `nurse` or `physician`. `treated` is the demand allocated to a clinic
  it can reach (below).
- **Urgent care**: on the first day of each month, in the declare phase, untreated urgent care
  causes deaths: monthly urgent episodes × (1 − treated ÷ need) × 2%, booked as `deaths`.

**Access** (`catchment.ts`): demand is split across the districts where residents live, in
proportion to residents, and allocated to sites (each school or clinic with its staffed
capacity) cheapest trip first by the congested district travel times (`travelSkims`); a trip
within one district costs 0 minutes. Schools and clinics measure those travel times once a
month, and again at once when the road network changes. Pupils travel at most `SCHOOL_TRAVEL_MINUTES` (40) and
patients `CLINIC_TRAVEL_MINUTES` (60). Unserved demand is reported by cause in
`stats.education.unmet` and `stats.healthcare.unmet`, `{ unreached, full }`. While nobody is
housed yet, everyone reaches every site. Reach also reports `trips` (count, minutes, km).

**School transport**: under `school-transport/public-buses` (paid by the government holding the
education power) or `family-paid` (paid by households), pupils reach schools within `busMinutes`
(75). Each month the payer pays the pupil-km beyond 40 minutes × 2 × 20 school days ×
`perPupilKm` (0.25) to external as `school-transport`, reported in
`stats.education.transport`, `{ carried, km, paid }`. `school-transport/none` is the rule when
none is in force. Why? reports pupils with no school in reach (`migration.services.no-school-in-reach`,
suggesting school transport) or none even by bus (`migration.services.no-school-by-bus`).

**Campus rooms**: each operating school's `laboratories`, `computerLabs` and `workshops`
× efficiency × `PUPILS_PER_ROOM` (50) give the city's places per room kind (`trackPlaces`). At
year end the places pupils already in upper secondary use are counted first (pupils × the rooms
each track needs per class); entrants are then assigned to tracks in `TRACK_CHOICE` order while
places last, and the rest join general, counted in `exams.withoutRoom`. A school has one
laboratory and one computer lab; the technical school (240 seats, 4 workshops, one laboratory,
one computer lab, costing 140,000 and 6,000 a month) is the only source of workshops, which the
electrical, mechanical and construction tracks need.

**Scholarships**: at each year end `yearEnd` counts scholars by tier on each grade's learned
bands (`scholarsByTier`), into `stats.education.exams.scholars`. Under
`scholarships/merit-tiers` the tiers are merit from `meritScore` (90) and excellence from
`excellenceScore` (95), and each month the education settle pays `meritIncrement` (60) or
`excellenceIncrement` (120) per scholar as `scholarship-payment`, split across school providers
by seats and skipping the payer's own schools; `stats.education.funding.scholarships` records
what was paid. `scholarships/none` is the rule when none is in force. Scholars do not yet
choose their school.

**Care billing**, on the first day of each month in the settle phase (`care-billing.ts`,
`claims.ts`; [ADR-035](../../../docs/adr/civitas/ADR-035-healthcare-demand-capacity-and-claims.md)):

- **Charges**: each service's episodes, scaled by treated over need, are charged at
  `CARE_CHARGES` (a consultation 40, an operation 5,000).
- **Plans**: 35% of residents hold a private plan, which covers 80% of a charge. Under
  `health-coverage/universal-public-insurance` the public plan covers up to `benefitShare`
  (0.7); under `private-plans-only` there is no public plan. The `health-coordination` policy
  decides which plan pays first: `private-primary` (the rule when none is in force),
  `public-primary`, `public-only` or `private-only`. `settleGroup` settles a month's claims per
  provider, service and payer.
- **Households** pay at once up to 5% of last month's net ledger receipts (`care-fees`). Under
  `health-advances/recoverable-advances` the policy's government advances the rest to clinics
  (`care-advance`), held by vintage in `WorldState.advances`; `collectInstalments` recovers it
  in instalments capped at `affordableShare` (0.1) of income (`advance-repayment`) and writes
  it off after `writeOffYears` (10). Under `no-advances` clinics forgo it.
- **Payments** reach clinic providers' accounts in proportion to staffed capacity.

`stats.healthcare.claims` reports the month's bills, and the invariant `claims-settled-once`
checks that the payers' parts add up to what was charged.

**Providers**: every school and clinic belongs to a provider in `world.data.providers`,
`{ id, kind, account, operator, regulator, buildings, founded }`, with `kind` `education` or
`health` and `operator` `public` or `private`. Each day, in the declare phase, education and
healthcare ask the `providers` owner to sync: it gives every school or clinic a provider
`prov-<building id>` and drops buildings that are gone. A provider is public when a
government's account owns its buildings.

**School funding**, the `school-funding` policy mechanism: under `public-provision` (also the
rule when none is in force) public schools are funded by their owner; under
`per-student-payment` the government holding education pays private schools `perStudent` (180
a month by default) for each pupil enrolled at the start of the period, split across schools by
seats, so each pupil is paid for once (ledger `education-payment`, monthly in settle).
`stats.education.funding` reports `{ enrolled, funded }`.

The setting `staffing` (group "Schools and clinics") is `qualified` in Realistic and Relaxed,
and `any` in Sandbox, where any working-age resident staffs a school or clinic.

**Regional staff** (`recruitment.ts`): on the first day of each month, education's and
healthcare's settle hire from the province a third of the gap residents leave in teaching and
clinical posts (at least one), and staff no longer needed leave at once (`nextRegional`). The
employer, the provider's account or else the building's owner, pays them
wage × `REGIONAL_PREMIUM` (0.5) each, split by the posts each building needs, to external as
`regional-staff`. Schooling and clinic care count local plus regional staff, reported in
`stats.education.staff` and `stats.healthcare.staff`, `{ needed, local, regional }`. Under
`staffing: "any"` nobody is hired. The inspector explains an understaffed school or clinic.

**Higher education** (`higher-education.ts`, [ADR-034](../../../docs/adr/civitas/ADR-034-education-cohorts-providers-and-skills.md)) runs at each academic
year's close and reports `stats.higherEducation`:

- **Higher institutes** (900 students, 45 posts) teach teacher training (four years), nursing
  (three, from the biology track) and higher technician (three, from the technical tracks,
  sciences or general secondary). 17% of each year's secondary graduates apply, seats within an
  hour by road limit them, 15% of students leave each year, and graduates trade their secondary
  qualification for teacher, nurse or technician. From 5,000 residents the province pays an
  institute's upkeep and payroll (`education-grant`) and lecturers come from the region;
  a smaller town pays for its own, and its lecturers are the teachers its schools leave.
- **National universities** (3,000 students, 210 posts) teach four five-year programmes:
  engineering (`engineer`, 27% of university applicants), economics and law (`professional`,
  45%), computing (`computing-graduate`, 13%) and the exact sciences (`scientist`, 5%). A
  scientist can fill any post asking for the secondary sciences track, and about one
  working-age arrival in five hundred already holds the qualification. A third of each year's
  secondary graduates apply, and a five-year class graduates 44% of its entrants.
- **Faculties of medicine** (1,200 students, 120 posts, 1.6 M) teach medicine in six years and
  award `physician`, from the biology and sciences tracks and general secondary; 10% of
  university applicants want it. Medicine is taught at the bedside: a faculty seats nobody while
  the city runs no hospital ward, and no more than three students for each resident physician.
  Clinical posts health buildings leave open count as jobs asking for physicians (40%) and
  nurses (60%), so a city short of clinical staff keeps the ones it trains and brings back those
  who trained away.
- **Residencies** ([ADR-035](../../../docs/adr/civitas/ADR-035-healthcare-demand-capacity-and-claims.md)): physicians become specialists through a four-year
  residency on the city's hospital wards. A ward has a place for each 8 beds (130 for a
  standard ward), filled up to two residents for each specialist living in the city; the
  region's specialists supervise at least a quarter of each ward's places, so a ward trains from
  its first year. Each year half the young physicians not yet in one start while places are free. Each pair of residents
  takes a tenth of a specialist's time from patients. `stats.higherEducation.residency` reports
  places, residents, entrants, working specialists, those needed (a quarter of the posts at
  operating theatres and intensive care) and the clinical time lost to teaching; residents are
  not counted among `students`. The services advisor raises a shortfall of specialists, naming
  a hospital ward where no ward trains them and the residents in training where one does.
- **Students who move**, under `studentMigration: counted`: applicants with no seat within an hour in
  the programme they want leave to study (`leftToStudy`) and up to 40% come back on graduating while jobs
  asking for their degree stand open (`returned`); a university fills up to 60% of its free
  first-year seats with students from the region, as far as half the city's free beds hold them
  (`regional`); and its graduates beyond the jobs asking for their degree leave at 60%
  (`drained`). Under `ignored` every student stays home.
- **Who pays**: `universityFunding` names who runs a university in a city of 30,000 residents or
  more: the nation by default, the province, or the city. A smaller city may build one and pays
  for it itself.
- **Private universities** (2,000 students, 150 posts) are owned and run by a firm, with no
  government money. They teach economics and law, computing and medicine (under the bedside
  rule). Of each year's applicants to a programme they teach, the families who would pay go
  private: 30% of the lower middle class, 50% of the middle, 90% of the upper middle and all of
  the two richest, never more than a fifth of the applicants. Households pay monthly tuition per
  student, a third of a middle-class income (`tuition`). An intake under 40% of its first-year
  seats is short; after two in a row the university announces it closes a year later
  (`stats.higherEducation.closing`) and admits nobody meanwhile, and on the day its students
  move to public seats or leave to study elsewhere. The services advisor warns after a short
  intake (`stats.higherEducation.shortIntake`, `services.university-struggling`) and while a
  closure is announced (`services.university-closing`). A firm asks to open one (an agreement
  of kind `firm-request`, `terms.request: "private-university"`, from `firm-private-university`)
  once the city passes 100,000 residents with none (the services advisor raises
  `services.university-offered`), and its own lower-middle-class and richer
  families, read from this year's secondary graduates, would fill at least 15% of the
  first-year seats; the region's students fill the rest. The offer costs the city nothing and
  stays open 6 months. Accepted with a 6×4 site, placed like the city's own buildings, it is
  built there at once and owned by the city's businesses (`command.request-needs-site` without
  one); refused, the firm stays away 3 years; left unanswered, it lapses and the firm asks again a
  year later.

The services advisor raises the students who leave (`services.students-leave`) and the
graduates who go (`services.graduates-drained`), and suggests an institute where schools and
wards hire from the region.

## Development (daily)

Private developers answer demand on zoned land.

**Demand**, net of what is built or under construction:

```text
openJobs     = (jobs − employed) + (regionalJobs − commuters)
residential  = floor(openJobs × 1.5 − vacantHomes − housingUnderConstruction)
commercial   = floor(population × 0.12 − retailJobs − retailJobsUnderConstruction)
industrial   = min(industrialMarket − industrialJobs − industrialJobsUnderConstruction,
                   unemployed + commuters + regionalLabor − inboundCommuters
                   − jobsUnderConstruction)
```

Retail jobs are those of commercial and mixed buildings, counted at full capacity. The
mixed-use zone answers residential demand, shared with the residential zone: a mixed-use
building adds homes, and its shops open as the census lets them. The regional labour pool
(`connections.regionalLabor`, 40) lets the first workshop open before anyone lives in the city.

**Growth pace** ([ADR-054](../../../docs/adr/civitas/ADR-054-growth-that-feeds-itself.md)): under `growthPace: fixed` the industrial market,
regional jobs and regional labour keep their configured sizes. Under `slow`, `normal` or `fast`,
the monthly economy moves the industrial market (`exportMarket.jobs`) towards half a job per
resident, by at most a yearly rate that holds near 30% until the city reaches tens of thousands,
then falls to about 17% at 100,000 and 12% near a million; `slow` takes two thirds of that rate
and `fast` one and a half times. A shrinking city loses market at the same pace. Regional jobs
and the regional labour pool become 5% and 10% of residents.

**Headroom** on the regional component = import capacity + production of operating plants (for
water, their firm supply) − the full demand of every building, operating or under construction. Developers never commit
load the network cannot carry.

**Building**, for each zone in the order residential, commercial, industrial, mixed, at least two
starts a day and more until a quarter of the market's unmet demand has begun, while its market's
demand remains (housing for residential and mixed, retail for
commercial, industry for industrial):

1. Candidate types are the zone's types whose load fits the headroom. A type qualifies when
   its capacity (housing, or jobs for non-residential types) is at most
   `max(demand, smallest candidate)`; nothing is built when demand is under half the smallest.
2. A type is drawn from the qualifying ones, if the developers' account can pay its
   construction cost.
3. A site is drawn among every footprint wholly inside the zone, free of buildings and lots,
   on ground that meets the type's site requirements, and beside the regional component,
   scanned in row order. Only the sites whose edge is most closed in are drawn from: each tile
   along the four sides counts when it is off the map, a road, line, building, lot, water or
   another zone, so a block fills from its corners along its streets. In four starts of ten,
   drawn from a `site-variety` stream of their own, sites up to four edge tiles less closed in are drawn from
   too, so blocks come out with back gardens, set-back houses and gardens off the middle.
4. The developers pay the external market, the building starts construction for
   `constructionDays`, they lease its footprint, and its load is subtracted from the headroom.

**Lots**: a zoned building holds a lot, its footprint and a yard (`Building.yard`, rectangles as
`x, y, width, height` in turn): a garden for homes and mixed use, a car park for shops and
offices, a loading yard for industry. After each start, the zone's free tiles around the new
building that no footprint of the zone's types could cover with a street beside it are dead
land, and each goes to the nearest lot beside it, the new building winning ties, so a strip
between two houses is shared between them. A yard reaches at most one footprint side past its
building and adds at most twice the footprint's area. When dead land is left over or runs on
past the new building's surroundings, it is a block core: where at least three lots border it,
they reach in again, up to four footprint sides and five footprints of yard, until they meet as
back gardens. A garden reaches further and holds more where the better-off live: its limits
scale by one plus the share of residents within six tiles whose class earns at least 1.3
baskets, so up to twice as large. Dead
land no lot can take, such as a strip zoned between two streets or a core deeper still, is
block green (`blockGreen`): its neighbours keep it at no cost to the city, and it adds
nothing to land value or to the parks residents reach. On the first of each month the census records its tiles, its largest piece and that piece's
neighbourhood (`stats.blockGreen`); a piece of 36 tiles or more raises the planning
advisor's `planning.block-green`, where developers ask for a street through it. Yards take only land no building could use, so a half-built block keeps every buildable tile
free. A road, water or another zone laid on a yard tile takes it out of the lot, and a building
the player places there takes it too; parks and public buildings have no yard. The yard belongs
to its building under the footprint's lease, at no premium of its own: it passes with the
building when that lease ends, and it becomes free land when the building is demolished. A
save from before lots keeps its buildings where they stand and settles its dead land into the lots beside them on loading.

**Height**: a type taller than the lowest tier goes up only where the lot's tier allows its
floors, the market absorbs what it holds, the networks have room for its load, the developers
can fund it and the ground carries it (soft ground is refused); a skyscraper also needs a
location rent premium of at least its tier's `minLocationRent`. Otherwise the best type a lower
tier allows goes up. The development report's `taller` names, for each zone whose land allows
more than the lowest tier and where nothing taller started that day, the tallest type allowed
and the first thing missing: `demand`, `electricity`, `water`, `funds`, `lot`, `soil` or
`land-value`. A skyscraper needs a location rent of at least 110 a month per home in new games,
which a centre reaches at about 100,000 to 300,000 residents.

**Rebuilding taller**: where a zone has no free lot and its tier allows more, developers replace
one of their buildings with a taller type that the lowest tier under its new footprint allows,
holds at least twice as much, and that the market, networks, land and their funds support. The
new footprint may stand anywhere on the old lot, the first spot in row order wholly on it, in
the zone and beside the same street, so a house's lot can take apartments. The old building
comes down first (a `redevelop` request paid by its owner, refused as `invalid-parameter` for a
footprint off the lot); the rest of the lot stays the new building's yard, and households it
housed beyond what the city still holds leave. Lowering a tier demolishes nothing, and land at the lowest tier is never rebuilt.
Developers scan the map once per building type a day.

Draws come from the `development` stream, so a seed picks the same types and sites.

## Migration (weekly)

Households move by weighing a monthly budget. `households.ts` builds it: `arrivingHousehold`
for a newcomer and `residentHousehold` for a household already here, each a `HouseholdBudget`
of `size`, `workers`, `dwellings`, `wages`, `rent`, `incomeTax`, `bills`, `schooling`,
`healthcare` and `recreation`, monthly and in currency units:

```text
value      = wages − rent − incomeTax − bills − schooling − healthcare + recreation
schooling  = pupils × unserved seat share × schoolShortfall        (250)
healthcare = need × unserved share × healthcareShortfall           (40)
recreation = size × park coverage × recreationValue                (15)
```

- **Park coverage** is the parks' `recreation` capability over residents, at most 1; a park
  serves 45 residents (400 m² at about 9 m² each).
- **Bills** count only the electricity and water billed to the households account. Every home
  is owned by a landlord today, who pays its bills, so they come to 0.
- **A newcomer's** own children and patients join the queue before the shortfalls are measured.
- **The resident budget** is a working household's, with the migrant age mix, at the city's
  employment rate. The city's own age mix would make an ageing city look poor and start a
  spiral of departures.

**Arrivals**:

```text
potential  = min(vacant dwellings, openJobs ÷ workers per household)
openJobs   = (jobs − employed) + (regionalJobs − commuters)
cityShare  = r^e ÷ (1 + r^e),  r = value ÷ referenceIncome,  e = elasticity
arrivals   = min(room, stochasticRound(potential × arrivalShare × cityShare × size × pull))
```

At parity half of the potential households choose the city, and none come when its value is
0 or less. Arrivals join the cohorts by the migrant profile (mostly 25–44, some children) and
bring `migrantSavings` (900) each, paid by the external market to households.
Splits by share (`drawByProfile`) are systematic draws: each part gets its whole share, plus
one more with the probability of its fraction, from one random number. The age bands of arrivals
and removals and the qualification splits on arrival, withdrawal and ageing use them, each on
its own stream, so rare groups appear in proportion even in small numbers.

**Service access** (`service-pull.ts`): `serviceAccess` takes the school share (enrolled ÷
students, 1 with no students) and the care share (treated ÷ demand, 1 with no demand), weighted
by residents ÷ (residents + 2,000). Shares judge a city of any size alike, so a hamlet grows
without services and a large city cannot:

```text
shortfall = 0.5 × (1 − school) + 0.3 × (1 − care) + 0.2 × (1 − clean)
pull      = 1 − weight × shortfall
leaving   = weight × shortfall × 0.002   (weekly share of households)
```

`clean` is the residents' share living clear of uncollected waste, weighted by how dirty each
district is (1 in a clean city or one without waste); families judge it as they see it today
under both rules, so the pull follows the streets as they clear. Households with no other
reason leave at that share, with the cause `services-missing`; the Why? panel explains fewer
arrivals (`migration.services.fewer-arrivals`) and those departures
(`migration.left.services-missing`, or `migration.left.waste-uncollected` when waste weighs more
than schools and care). That is the `light` rule of the `missingServices` setting.

Under `missingServices: felt` (Realistic), families judge what the region has heard
(`serviceRepute`, saved with the game) rather than this week's shares. Each week it moves towards
today's access: bad news spreads over about 26 weeks and good news comes back in about 10, so a
shortfall bites gradually and opening schools and health posts brings families back. Care is
judged by the health post first: its share of visits given, times the share of other care given
at home or in another town of the province, so a town that refers its hospital patients counts
as served and one without a health post does not. Services weigh with the square of the size,
`residents² / (residents² + 3,000²)`: 10% at 1,000 residents, half at 3,000, 92% at 10,000.

```text
shortfall = min(1, 0.7 × (1 − school) + 0.45 × (1 − care))
repelled  = 1 − 0.97 × (1 − clean)
pull      = max(0.25, 1 − weight × shortfall) × repelled
leaving   = weight × shortfall × 0.015 + 0.022 × (1 − clean)   (weekly share of households)
```

Uncollected waste is judged apart from schools and care, at any size, since families see the
piles in the street: a city buried in its own waste turns nearly every newcomer away, work or
not, and loses households until it shrinks a few percent a year (6,000 residents fall to 5,400
over four years on the default map). Streets waiting a day or two count for little, since
`clean` weighs each district by how dirty it is; once collection resumes, families come back
within a year.

Under `wasteTolerance: by-class` (Realistic, with `arrivals: open-posts`), classes tolerate the
piles differently, and that rule replaces the uniform one above for waste. Arrivals of each class
fall by `dirt × repel` and households leave each week at `dirt × departure`, poorest first:

```text
repel     = 0, 0, 0.3, 0.95, 1, 1, 1, 1
departure = 0, 0, 0.005, 0.035, 0.05, 0.06, 0.07, 0.07
```

The poorer classes keep coming wherever there are jobs and homes they can pay, and the city grows
poorer: on the default map four years without collection take a 6,000-resident city to 18,000,
the lower middle class down 44% and the middle class down 76% while the lower and working
classes multiply. Approval falls to about 0.3. Once collection resumes, approval is back in six
months and the middle classes return over the following years. Departures over waste carry the
cause `waste-uncollected`. Older saves keep `everyone`, the uniform rule.

A town without schools or care keeps at least a quarter of the newcomers it would draw
(`FELT_RULES.floor`), so it ends up smaller but keeps growing: on the default map one with no
services is 14% smaller at year 10 and 43% smaller at year 20, and services opened late halve
the gap within a year.

Departures for missing services add to departures for any other cause. While arrivals still
hold, the Why? panel warns that word is spreading (`migration.services.word-spreading`) once the
pull would fall more than 3 points when it has spread, with how many fewer households would
come.

**Departures**: when the region pays better, a growing share of households has a reason to
leave. Moving costs spread half either side of `movingCost` (`MOVING_COST_SPREAD`), so the share
whose cost the lead repays over `paybackMonths`, `(referenceIncome − value) × paybackMonths`,
rises evenly from none at half the cost to all at one and a half times it
(`regionDepartureShare`). Otherwise unemployed households have one when savings per household
fall below a month of rent, bills, schooling and healthcare; the cause that sends more households
away decides the week, and Why? names it.

```text
departures = stochasticRound(households with a reason × departureShare × size)
```

Leavers go by the emigrant profile and take their share of household savings, paid to the
external market as `emigrant-savings`.

`config.migration`: `referenceIncome` 900, `elasticity` 2, `arrivalShare` 0.35,
`departureShare` 0.15, `movingCost` 3,000, `paybackMonths` 24.

## Demographics (monthly)

Seven age bands: 0–4, 5–14, 15–24, 25–44, 45–64, 65–79, 80+. Every rate applies to the counts
at the start of the month:

- **Deaths** per band = `stochasticRound(count × mortality / 12)`; yearly mortality runs from
  0.03% (5–14) to 11% (80+).
- **Ageing** per band = `stochasticRound(count / (bandYears × 12))`, moved to the next band;
  80+ is the last.
- **Births** = `stochasticRound(Σ count × fertility / 12)` into 0–4. Under `fertility: today`,
  Argentina's rates now, about 1.5 children per woman, yearly fertility is 0.022 per person aged
  15–24 and 0.026 aged 25–44; under `high`, about 2.9, it is 0.035 and 0.055. At today's rates a
  grown city's youngest band settles near 5%, and a city that stops growing ages gradually, to
  about 21% over 65 after 50 years.
- Residents over housing capacity leave by the emigrant profile. Demolishing a home applies
  the same rule at once.

## Housing and social classes (daily, in the census)

Residents belong to eight social classes, poorest first (`social-classes.ts`): extreme lower,
lower, working, lower middle, middle, upper middle, new rich and traditional. Each earns a set
number of basic baskets a month (`CLASS_INCOME`, a basket costing one wage) and carries a share
of a home's rent (`RENT_SHARE`): the two poorest a third and a half, since they live in rooms of
shared homes, the working class three quarters, since it rents a building's smaller units, and
the rest all of it. A new game starts in the City of Buenos Aires' mix of 2026 unless the
scenario gives its own. Under `arrivals: open-posts` (the default) a newcomer household joins the
class its pay places it in: its earners take the city's open jobs at what their building type
pays, or the region's at its wage, and its income is measured against its own basic basket by
the number and ages of its members (INDEC adult equivalents), with IDECBA's cut-offs at 0.54, 1,
1.59, 2.5 and 5.09 baskets. About a quarter of employees earn half the average, as unregistered
employees do, and as many earn half again above it, so a city of better-paid jobs draws a
better-off population. Under `city-mix`, and in saves from before version 61, newcomers arrive
in the Buenos Aires mix.

The census places residents each day (`housing.ts`). A home asks its floor area at the rent a m²
asks where it stands: the city's rent level, raised by the land value for homes there and by the
scarcity multiple. Newcomers take the dearest home they can afford, under 30% of their income,
within 45 peak-hour minutes of work, settling for up to 75 minutes and the `fallback` burden
when nothing nearer fits. On a month's first day a share of households paying too much look for
a cheaper home; those who find none are counted as unhoused, and migration weighs their leaving
(`priced-out`). The `housingPressure` setting sets the thresholds:

| `housingPressure` | Looks to move above | Cannot pay above | Fallback | Rents rise to | Rents fall to |
| ----------------- | ------------------- | ---------------- | -------- | ------------- | ------------- |
| full              | 30%                 | 50%              | 40%      | ×1.5          | ×0.7          |
| soft              | 40%                 | 65%              | 50%      | ×1.25         | ×0.85         |
| off               | never               | never            | —        | ×1            | ×1            |

**Scarcity multiple** (`scarcityMultiple`): 1 at 5% of homes vacant, rising as vacancy falls to
its peak with no home free, and, under `vacancyRents: fall`, falling below 1 as vacancy grows to
its floor at a fifth of homes empty. It eases toward that target by at most 2 points a month
on the way up, 5 on the way back down to 1, and 2 below 1, so a filling city sees rents climb over
years and an emptying one takes over a year to reach its floor. Under `vacancyRents: hold` it
never falls below 1. Developers' land bids follow the rents, and the planning advisor warns
while rents fall (`planning.rents-falling`).

## Economy (monthly)

Every flow is `world.transfer`, in the order money reaches each party. A bounded payer pays
at most its balance, and later figures use what actually moved. Amounts are whole centavos:
each charge converts its price in units with `toCentavos`, or rounds an amount already in
centavos (a tax rate times wages paid, a share of income) with `roundCentavos`, once, half to
even, where it is charged. A charge that rounds to 0 moves nothing.

| #   | Flow                        | From → to                                      | Amount                                                                                                                                          |
| --- | --------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `wages`                     | building owner → households                    | workers × wage, per building, less the inbound commuters' share                                                                                 |
| 1b  | `commuter-wages`            | building owner → external                      | the inbound commuters' share of each payroll                                                                                                    |
| 2   | `exports`                   | external → businesses                          | workers × `exportsPerWorker`, per industrial building                                                                                           |
| 3   | `regional-wages`            | external → households                          | commuters × wage                                                                                                                                |
| 4   | `rent`                      | households → businesses                        | households × dwelling area × rent per m² × (1 + land value for homes there) × the residents' cash share by tenure, per developer-owned building |
| 5   | `income-tax`                | households → each levying government           | wages paid (local and regional) × each levying government's income rate, innermost first                                                        |
| 5b  | `pensions`                  | external → households                          | residents aged 65 or over × 0.55 of the scenario wage, under `pensions: national`                                                               |
| 6   | `electricity`               | each consumer → municipality                   | metered kWh × the tariff that applies to the consumer, from `utilityTariff`; the municipality's own use is free                                 |
| 7   | `water`                     | each consumer → municipality                   | metered m³ × the tariff that applies to the consumer, from `utilityTariff`                                                                      |
| 8   | `electricity-imports`       | municipality → external                        | imported kWh × import price                                                                                                                     |
| 9   | `water-imports`             | municipality → external                        | imported m³ × import price                                                                                                                      |
| 9b  | `generation-fuel`           | generator owner → external                     | diesel litres the month's generation burned × the wholesale diesel price, per owning account                                                    |
| 10b | `regional-shopping`         | households → external                          | the share of household spending the city's shops cannot serve, under `shopping: local-shops`                                                    |
| 9e  | `commuting-fuel`            | households → external                          | litres residents' cars burned on the city's roads × the pump price                                                                              |
| 9f  | `freight-fuel`              | businesses → external                          | 2% of shop sales at the base fuel price, scaled by the pump price                                                                               |
| 9g  | `fuel-tax` / `fuel-subsidy` | buyers and the government whose policy applies | litres bought × the policy's amount per litre                                                                                                   |
| 9c  | `electricity-contracts`     | contract owner → external                      | kWh drawn from each grid contract × its price a kWh                                                                                             |
| 9d  | `generation-gas`            | gas plant owner → external                     | m³ of gas the month's generation burned × the gas price                                                                                         |
| 10  | `consumption`               | households → businesses                        | household spending, from disposable income and savings                                                                                          |
| 11  | `business-tax`              | businesses → each levying government           | (exports + rent + consumption) × each levying government's business rate, innermost first                                                       |
| 12  | `upkeep`                    | building owner → external                      | `monthlyUpkeep`, per building                                                                                                                   |
| 13  | `dividends`                 | businesses → households, external              | under a growing pace, a quarter of the businesses' balance above six months of their spending, split by `ownership`                             |

**Wages by qualification** (`wages.ts`, under `wages: qualified`): each building type lists the
shares of its jobs whose post needs a qualification (`posts`): shops ask secondary school of a
third of their staff, offices the computing track and technicians, workshops and factories the
mechanical and electrical tracks, power plants and pumps skilled staff only. Every month the
posts are filled from the residents holding each qualification, best-paid first. A filled post
pays that qualification's wage factor, and a post nobody qualified fills pays what its worker
holds. Degree posts pay most: engineers 2 basic wages, accountants and lawyers
(`professional`) 1.9, computing graduates 1.8. Office towers and skyscrapers ask a degree of
nearly a third of their staff, smaller offices of a sixth, and power plants, waterworks and
factories employ a few engineers. Office towers and skyscrapers give 2% of their posts to
scientists, factories and vertical factories 1%, out of their secondary-school posts. Degree holders are the city's university graduates, those who come
back after studying away, and the arrivals who bring one, about 7% of working-age newcomers; an engineer can fill a technician's
post and a computing graduate a programmer's, at that post's pay. A technician's post with no technician goes to a
graduate of a secondary technical track at that track's wage, electrical first, then mechanical,
construction and computing, so technical schools raise pay at workshops and offices. Graduates beyond the posts
that use them earn the basic wage, 0.936 of the scenario's wage; the economy report counts them by qualification (`wages.unused`, above secondary school
only), and Why? names them (`economy.graduates-idle`). Under `wages: flat` every job pays the
scenario's wage.

**The town wage level** ([ADR-051](../../../docs/adr/civitas/ADR-051-social-classes-and-housing.md), under `wageLevel: town`):
a new town pays 0.65 of what the same job pays in the City of Buenos Aires, and every wage paid in
the town follows that level: posts, care staff, recruitment premiums and municipal pay. The
level rises toward the City's only as the town earns it, with better-paid posts held by
qualified workers and posts nobody fills, by at most 0.005 a month up and 0.0025 down; posts
filled by the region's commuters, and years alone, earn nothing. Workdays lost to untreated
illness come out of pay. What a household keeps in the region falls by the same share, so
newcomers weigh a poorer town fairly against a poorer region, and families leaving a town short
of schools, care or waste collection come mostly from the better-off. At year 20 a well-run town
reaches about 93,700 residents, 29% of households lower middle class or above (96,200 and 51% on
the City's pay); a badly run one ends near 53,000 and 22%. Under `city` every job pays the
City's wage from the start.

**Shopping in the region** ([ADR-051](../../../docs/adr/civitas/ADR-051-social-classes-and-housing.md), under `shopping: local-shops`):
households buy from the city's businesses only as far as its shops can serve them and spend the
rest in the region (`regional-shopping`). Daily needs stay in town once it has a quarter of the
shops its residents could support, and everything stays at three quarters; a starter town
already has them. The economy report gives the share that stayed and what left
(`economy.shopping`), and `economy.shopping-away` fires while more than a tenth of spending
leaves; the planning advisor raises it (`planning.shopping-away`), urgently above half. Over 20
years a town that zones industry and no commerce spent 64% of its household budget in the region
and collected 27% less turnover tax. Under `anywhere` everything is bought from the city's
businesses.

**Pensions** (`pensions.ts`, under `pensions: national`): every resident aged 65 or over draws
a national pension of 0.55 of the scenario wage a month, paid from outside the city and untaxed,
so households spend it in local businesses, which pay taxes on it. It adds to households'
disposable income and leaves unchanged where a working household chooses to live. In a
well-run city of about 108,000 at year 20 it brings in 6% on top of the wage bill, household
spending rises 10% and the treasury holds 12% more.

**Generation fuel**: each hour, utilities meter 0.27 litres of diesel for every kWh the network
draws from a diesel generator, by the account that owns it. The month's bill prices it at the
local wholesale price, about 0.82 a litre at 75 a barrel, so a diesel kWh costs about 0.22,
above the default 0.18 tariff. Under `generationFuel: free`
generators burn fuel nobody pays for and the books carry no `generation-fuel` line.

**Oil and fuel** ([ADR-045](../../../docs/adr/civitas/ADR-045-world-oil-price-fuel-costs-and-the-electric-share.md), `fuel.ts`, `world.data.fuel`):
`oilMarket` decides how the world price of a barrel moves. `steady` holds it at 75; `normal`
lets it drift back toward 75 over a couple of years, with an occasional supply cut (30–80% up)
or glut (25–45% down); `volatile` doubles the drift and triples the shocks. Each month a third of
the gap between the world price and the local wholesale fuel price passes through, so a shock
reaches the city over about a quarter. Diesel generators pay the local wholesale price, gas
plants a gas price that moves with it, and supplies run in the order of what a kWh costs at
the month's prices. Each month's record keeps the oil and pump prices, the electric share of
cars and what households, businesses and the treasury spent on fuel (`history[n].fuel`).

Under `vehicleFuel: bought`, households pay each month for the fuel residents' cars burned on
the city's roads (`commuting-fuel`), out of what they would spend in shops, and shops pay for
the fuel their freight burned delivering what households bought, 2% of their sales at the base
fuel price (`freight-fuel`). Cars turn electric as the fleet renews, about one in 144 a month:
buyers pick electric more often the more a km at the pump costs against a km at the household
electricity tariff, and the later the era. Electric cars burn no fuel.

The `fuel-pricing` mechanism, open to any government that taxes over the city (the city's own
overriding the nation's), adds a tax on each litre households and shops buy (0.30 by default, up
to 3, `fuel-tax`) or a subsidy of part of each litre (0.20 by default, up to 2 and never more
than the wholesale price, `fuel-subsidy`). Buyers weigh the pump price with it, so a tax speeds
the turn to electric cars and a subsidy slows it. Fuel for power stays untaxed.

**Large power supplies** ([ADR-058](../../../docs/adr/civitas/ADR-058-large-power-supplies-and-how-they-deliver.md)):
grid contracts buy power from the national grid at a substation, with the capacity charge paid
as upkeep and each kWh billed as `electricity-contracts`:

| Contract | Capacity | Build   | Upkeep a month | Price a kWh | Opens                                                    |
| -------- | -------- | ------- | -------------- | ----------- | -------------------------------------------------------- |
| S        | 10 MW    | 150,000 | 20,000         | 0.14        | from the start                                           |
| M        | 100 MW   | 1.5 M   | 200,000        | 0.12        | a city of 30,000 residents                               |
| L        | 1 GW     | 12 M    | 2 M            | 0.10        | the near era, or earlier by an interconnection agreement |

Gas plants burn gas billed as `generation-gas`, at 0.30 a m³ when oil sells at 75 a barrel,
following the oil price; under `gas: off` placing one is refused (`command.gas-off`):

| Plant                    | Output | Build | Upkeep a month | Gas a kWh | Cost a kWh  |
| ------------------------ | ------ | ----- | -------------- | --------- | ----------- |
| Gas turbine (open cycle) | 50 MW  | 55 M  | 230,000        | 0.276 m³  | about 0.096 |
| Combined-cycle plant     | 500 MW | 900 M | 1.5 M          | 0.167 m³  | about 0.063 |

The large solar farm, 78 × 78 tiles, gives 100 MW on average over a year for 550 M and 220,000
a month, following each month's sunlight and burning nothing; tracking bifacial panels raise
its output by a quarter in the near era. Placing contract M in a smaller city is refused
(`command.city-too-small`). Before the near era, a city may ask the province for an interconnection
agreement, granted once the city already draws 100 MW (all of a contract M); under it the city
may build contract L, which keeps running after the agreement ends, while building another
needs a new agreement or the era.

**Dividends** (`dividends.ts`): under `growthPace` slow, normal or fast, businesses keep six
months of their own spending as a reserve and each month pay out a quarter of their balance above
it. Under `ownership: mostly-outside` (the default) a fifth goes to the city's households and
the rest to owners outside the city, so dividends come to about a tenth of residents' wages;
under `residents`, and in saves from before version 60, the households get 80%. At the `fixed`
pace profits stay with businesses.

Every government that levies a kind of tax over the city collects it at its own rate, so rates
stack (`levyingGovernments`, `collectTax` in `taxes.ts`). The ledger then rolls: this month's entries become
`previous`, and a `ledger` change is published.

Other transfers happen outside the monthly cycle: `founding-grant` (national treasury →
municipality) and `investment` (external → developers) at the founding, `construction`
(builder → external) when a building or road starts, `earthworks` (grader → external) when
land is graded, `loan-disbursement` (external → borrower) when a loan is taken, `migrant-savings` with each arrival and `emigrant-savings` with each departure. Each converts its price in units with
`toCentavos` at the point it is charged.

A building's **households** are `ceil(residents × dwellings / housing)`, at most `dwellings`,
so a partly filled dwelling is one household. **Tenure** (`tenure.ts`): under `tenure: census`
(the default) each class holds its homes in the City of Buenos Aires' shares, 52% owning, 36%
renting and 12% informal or lent city-wide, owning rising with income. A renter pays its home's
full rent, an owner a fifth of it in fees and upkeep (`OWNER_COSTS`), an informal or lent home
nothing, so households pay about 45% of what full rent would add up to, and each weighs that
share when it judges a home. Market rent, land value, developers' returns and parcel prices use
the full rent. Under `everyone-rents`, and in saves from before version 59, every household pays
full rent. Housing types carry
`dwellings` and `dwellingArea`: a house has 2 of 110 m², an apartment block 24 of 62 m², a
mixed-use building 12 of 65 m².

**Household spending** follows income. Households' disposable income for the month is the
wages and regional wages they received, minus the rent, income tax and utility bills they
actually paid. They spend:

```text
fromIncome = 0.85 × max(0, disposable)
spending   = fromIncome + 0.03 × max(0, savings − fromIncome)
```

`CONSUMPTION_SHARE` (0.85) and `SAVINGS_DRAWDOWN` (0.03) live in `systems/economy.ts`. Spending
stays within what households hold, so they never go into debt, and their savings level off as
income and drawdown balance.

Default prices, in currency units: wage 1,500 a month; rent 9 per m² of an occupied dwelling a month; electricity
imported at
0.14 and sold at 0.18 per kWh; water imported at 1.1 and sold at 1.4 per m³; a road tile costs 220; earthworks cost 12 per m³ cut
or filled and reclamation 30 per m³ of fill that turns water into land.

## Transfer agreements (monthly)

Agreements between governments are a registry of kinds (`agreements.ts`): each kind declares its
terms, how a simulated government answers it, what taking effect does at once and what each
month in force settles, and `activeAgreement(world, government, kind)` finds the one in force.
Besides transfers, the kinds are land cessions (see the city limits in the world model), bulk
water (see aqueducts) and grid interconnection (see contract L). Governments may agree
monthly transfers (
[ADR-031](../../../docs/adr/civitas/ADR-031-fiscal-federalism-transfers-and-public-debt.md),
step 5). A simulated payee always accepts; a simulated payer accepts only when last month's
budget surplus, financing excluded (`lastMonthBudget`), covers the monthly amount, and its answer
carries the surplus it measured. Each month, before loans are serviced, `public-finance` pays
every agreement in force under `transfer`; a payer short of money pays what it has and the rest
is recorded as the agreement's shortfall. An agreement ends after its last month, and every
change reaches the page as an `agreement` change. Co-funded works and service contracts are
not modelled yet.

## Region (monthly)

The province's other cities are simulated as aggregates around the playable one
([ADR-032](../../../docs/adr/civitas/ADR-032-aggregate-regions-and-flows-across-borders.md), first slice; `region.ts`).
The scenario lists them in `aggregates`: for Buenos Aires, three conurbano corridors, La
Plata, Mar del Plata and Bahía Blanca, each with cohorts, dwellings, jobs, developable hectares
and a position. Each month, in the settle phase before public finance and the economy, every
aggregate city:

- ages its residents with the shared `monthOfLife` (`demography.ts`);
- settles wages, exports, rent, taxes, consumption (`householdSpending`, `households.ts`) and
  imports; taxes collected there are booked as `regional-income-tax` and
  `regional-business-tax`, so revenue sharing pools only the playable city's collections;
- receives 40 a month per resident from the province for public services, which starts with a
  year of those costs in reserve;
- builds dwellings, then jobs, at most 0.5% a month, limited by its land and funds.

Links, commuters, trade and utility flows between cities, regional migration and the province
map are not modelled yet.

## Public finance (monthly)

**What a public building costs to run**: its owner pays its upkeep and its staff's wages every
month (`upkeep`, `wages`), and the wages are the larger part. A school with 4,000 a month in
upkeep employs 18 staff earning about 27,000, so it costs about 31,000 a month; in a bare-land
town of about 316 residents that is more than the treasury takes in, and opening the first
school without a surplus to match puts it into a fiscal emergency. Judge what a service costs
by its upkeep plus its posts at their wage. `runningCost` (`wages.ts`) prices a type's upkeep plus a full staff at the
city's current wages, and in the month one of the player's buildings opens with a running cost
above last month's running surplus (`lastMonthRunningSurplus`, construction added back),
`finance.running-cost` reports it and the treasury advisor raises `treasury.running-cost`; a
college another government pays for costs the city nothing.

Governments borrow from the external market ([ADR-031](../../../docs/adr/civitas/ADR-031-fiscal-federalism-transfers-and-public-debt.md),
step 1). A `Loan { id, borrower, lender, principal, outstanding, rate, termMonths, instalment,
arrears, takenAt }` lives in `world.data.debt.loans`, and `debt.revenue[government]` keeps the
last 12 months of each government's revenue: its account's inflows, except loan disbursements
and founding grants.

```text
rate = 8% + min(25 points, 0.2 × yearly debt service ÷ yearly revenue)
       + 5 points while any instalment is past due
```

With no revenue the spread is the maximum. Each month the `public-finance` system, in the
settle phase before the economy, accrues interest on `outstanding` and collects the
instalment, interest before principal (ledger reasons `interest` and `principal`). What a
borrower cannot pay stays outstanding as `arrears`, owed with the next instalment, so no money
is created; a loan with nothing owed is removed.

## Revenue sharing (monthly)

Taxes are assigned by kind ([ADR-031](../../../docs/adr/civitas/ADR-031-fiscal-federalism-transfers-and-public-debt.md),
steps 2–3). With the `taxAssignment` setting at `shared` (Realistic), the nation levies income
tax and the city and the province levy business tax; at `local` (Relaxed and Sandbox) the city
levies both and nothing is shared. A new game founds each government at 0% on every tax it does
not levy, and arriving families budget for the income tax every government levying it over the
city adds up to (the nation's 5% under `shared`). `set-tax-rate` is refused with `not-levied` for a kind the
actor does not levy.

**Property tax** (`propertyTax: levied`, new games): the city taxes each home's rental value, its
list rent, owner-occupied homes included, monthly, and occupants pay it as its own line beside
rent. Each family pays its class's band on its share of the home, booked apart
(`property-tax-1` to `property-tax-5`):

| Band  | Classes                  | Default rate |
| ----- | ------------------------ | ------------ |
| $     | extreme lower and lower  | 3%           |
| $$    | working and lower middle | 5%           |
| $$$   | middle                   | 7%           |
| $$$$  | upper middle             | 9%           |
| $$$$$ | new rich and old money   | 12%          |

A young city averages about 4.6% of rental value, rising as richer families arrive. Nothing is
levied below 1,000 residents and the full rates from 3,000, evenly between. `set-tax-rate` sets
one band (`property3`, 0–50%) or all five with `tax: "property"`, moving their mean and keeping
their spread, through the legislature like other taxes; the opposition proposes one tax or band
at a time, in turn. The tax weighs on what families keep and on whether a home is affordable, so
a band pushed too far prices its families out, and approval reacts city-wide in proportion to
the families affected. Shops, offices and industry pay business tax instead. Each home's card
and the map show the band most of its families are in.

**Land valuation** (`landValuation: rent-paid`, new games): land is valued on the rent residents
actually pay at the town's wage level, phased in between 5,000 and 15,000 residents, so a small
town's land is valued as on list rents and premiums grow more slowly in a large city (about 51M a
year at year 20 in the reference run, against 161M).

Under `shared`, the rules in `WorldState.revenueSharing` (the Argentine `COPARTICIPACION` in
`scenario.ts`) apply. Each month, before loans are serviced, `public-finance` pools what the
collector booked of the listed taxes in the month just closed:

- **Primary shares** go to governments or to named pools: the city 2.95%, the provinces 54.66%
  and the recovery fund 2%.
- **Secondary coefficients** divide each pool: Buenos Aires takes 0.1993 of the provinces' pool
  and 0.785 of the recovery fund.
- **Shares for governments off the map** stay with the collector.

A sharing recipient may borrow against its share, `borrow { guarantee: "shared-revenue" }`:
the spread is halved, and arrears are paid from the share under `debt-guarantee`.

## Extraction (daily)

Each day, in the settle phase after service is allocated, every operating extractor takes whole
units from the revealed deposit under it, scaled by its electricity service, and sells them on
the external market ([ADR-037](../../../docs/adr/civitas/ADR-037-soil-layer-and-finite-resource-deposits.md), step 4).
Its owner books the margin, price × grade − extraction cost (which rises with depth), under
`extraction`. An empty deposit yields nothing more, and changed deposits reach the page as a
`deposits` change.

## Leasing (monthly)

In the settle phase the `leasing` system asks the `land` owner to charge each lease its ground
rent (`ground-rent`) and premium instalment (`lease-premium`), and to settle every lease past
its term: a renewal (`lease-renewal` when paid upfront) or a return of the land and its
buildings to the government. A developer pays an upfront premium under `lease-premium` when it
leases a site ([world-model.md](./world-model.md#land-and-leases)).

Under `landIncome: building` (new games) premiums paid to a government land in its capital fund
(`<account>:capital`), apart from its treasury. The fund pays first for construction,
renovation, earthworks, surveys and land bought from the province or a neighbour, each
instalment included, and the treasury pays the rest; interest, wages, upkeep and fuel come from
the treasury alone, so a city whose taxes and tariffs fall short of its running costs runs short
of money even while developers keep paying premiums. Under `spendable` premiums join the
treasury and pay for anything.

## Reliability (monthly)

Buildings and road segments wear month by month
([ADR-018](../../../docs/adr/civitas/ADR-018-condition-maintenance-and-scheduled-failures.md), first slice). A condition
is `{ value, at, rate }`, read on demand; it starts when an asset first operates through a
month's close. The `condition` owner is its only writer. The `reliability` system runs in
settle after leasing and posts `wear` and `restore` requests to it. The `wear` setting at
`slow` halves the pace, `off` stops wear, and `original` keeps the road rules saves from before
version 42 were played with.

- **Worn plants deliver less**: full output down to condition 600, falling to half at 0.
- **Failures**: power and water plants fail on seeded per-plant monthly draws, scaled by the
  `failures` setting. The owner pays the repair to the external market (`repair`), and the
  plant is out of service for 3 days, or none when `repairs` is `instant`.

- **Maintenance**: each government pays monthly for what its assets need, 1.5% of their
  replacement cost a year, at the share its `asset-maintenance` policy funds (`maintenance`):
  `budget` funds 0–150% (`funded`, 1 by default), and `full` (the default) funds all of it.
  Underfunded assets wear faster.
- **Potholes**: below 70% condition a road segment stays open but its free-flow speed falls
  to as little as half and its capacity to 70% at 0%, which congested travel times, routes and
  traffic assignment all use, and driving it costs up to 0.2 a km in car repairs. Each month
  households pay that damage to local businesses (`car-repairs`, checked by the invariant
  `car-repairs-from-households`). Development prices commuting at `carCostPerKm`: 0.25 a km
  to run a car plus the network's average pothole repairs. Below 35% the pavement is broken.
- **Road wear**: a quiet street that is fully maintained wears from new to its first potholes in
  15 years. Traffic multiplies that by `1 + 1.5 × utilisation`, plus the overload term above
  capacity, and underfunding by `1 + 9 × unfunded share` (×3.25 at 75%, ×5.5 at 50%, ×7.75 at
  25%).
- **Repaving**: with the budget fully funded, a potholed segment is resurfaced to new at 40% of
  the replacement cost of the condition restored (`resurfacing`). A partial budget patches, at
  15%, only the funded share of each month's wear (`patching`), so potholes stay. A broken
  segment is rebuilt as new road at its full replacement cost, paid in proportion to the funding.
  Under `original` wear a patch restores 20% condition and broken roads resurface at 40%. The
  monthly report adds `works` and `potholes`.
- **What funding buys**: in the developed Buenos Aires, potholes appear after 4.2 years at 75%
  funding, 2.5 at 50% and 1.8 at 25%, and full funding resurfaces at about 12.75 years. Over 15
  years 25% and 50% funding cost the city more than full funding, before households' car
  repairs; 75% stays cheaper, at the price of potholes, car repairs and more closures.
- **Road failures**: worn road segments fail and close for 2 days, and routes go around them.
  Failures, pothole damage, maintenance and repair costs all follow a segment's length in
  tiles, so long roads wear, fail and cost more.
  Wear and closures survive edits elsewhere on the network.
- **Backup power**: clinics and hospitals keep power from backup generators for up to 72 hours
  a month, paying for fuel (`backup-fuel`); after that the building goes dark for the rest of
  the month, and its hours and power return with the next. `Building.backup` counts the month's
  hours, so the page can show the hours left.
- **Report**: each month the system reports condition, maintenance paid against needed,
  failures and what is out of service under the `reliability` diagnostics key.
- **Alerts**: a `breakdown` change goes to the page only when a failure leaves residents without
  power or water.

A hard reserve margin, emergency imports, repair crews and queues, and closures that split the
utility networks are not modelled yet.

## Public approval (monthly)

Residents judge their governments each month in the respond phase, before governance
(`opinion.ts`, [ADR-029](../../../docs/adr/civitas/ADR-029-institutions-as-configurable-mechanisms.md), step 1).
Approval, from 0 to 1, is the share of adults satisfied with seven outcomes against what they
have come to expect (the streets against good repair): disposable income per household, employment, rent affordability,
electricity and water service, school seats and clinic care, and, in games that judge them, the
streets they drive.

- **Satisfaction** with each is a logistic of the gap between outcome and expectation over its
  sensitivity, so an outcome that meets expectations satisfies half of residents.
- **Expectations** move halfway to a changed outcome in 12 months, so a cut hurts approval at
  first and fades.
- **Attribution**: each outcome counts against the government holding its power over the city
  (urban planning for employment and affordability, infrastructure for utilities, education
  for schools, healthcare for clinics); income is split among the governments that taxed the
  city, by what each took.
- **Weights**: adult bands count by population, each weighing the outcomes by `BAND_WEIGHTS`:
  the young care more about schools, the old about clinics.
- **Streets** (under `streetsOpinion: judged`): residents judge last month's driving on each
  government's own streets against streets in good repair, always, so they never get used to
  potholes. Each road segment counts by how much it was driven and how bad it is: a smooth
  street counts nothing, fresh potholes a fifth, deep ones up to four fifths, a broken or closed
  street all of it. What residents remember moves halfway to the streets as they are now every 3
  months (`STREETS_MEMORY_MONTHS`), so the cost builds over months and repairs win it back over a
  few. Dissatisfaction follows `STREETS_SEVERITY`: nothing within the first 5% of driving gone
  bad, a third with every street lightly potholed, most once potholes run deep, all with every
  street broken, so each further cut in maintenance costs more. Each government answers in full
  for the streets it owns, whose repaving its maintenance budget pays. With all of them broken it
  loses about 7 points of approval in a town of 2,000, 14 at 20,000 and 18 at 100,000 residents
  or more; deep potholes everywhere cost a large city about 16.

`opinion` keeps the city's expectations and each government's last approval, and each judged
government reaches the page monthly as an `opinion` change with its breakdown.

## Legislature (weekly)

Under the `legislature` setting's `bills`, the player's tax rates (`set-tax-rate`), borrowing
(`borrow`) and the enactment or repeal of a policy enacted by law or constitutional reform become
pending bills when sent through `Simulation.submit`; the result carries the bill's id
(`{ ok: true, bill }`), and sending the same command while it is pending is refused with
`bill-pending`. Decree policies and every other command apply at once, as `execute` does for
tests, experiments and simulated governments
([ADR-029](../../../docs/adr/civitas/ADR-029-institutions-as-configurable-mechanisms.md)).

Each week every chamber votes its pending bills, after the month's approval is on record: the
governing bloc votes yes, each opposition bloc votes yes once the government's approval reaches
its threshold, and the chair breaks a tie. A simple majority is more than half the seats, a
constitutional one two thirds. A passed bill applies its command; one no longer allowed lapses
with that refusal. Each bill reaches the page as a `bill` change with every bloc's vote and
reason, and leaves the record a year after it is decided (`bill-removed`). Buenos Aires's
legislature has 60 seats: governing 24, a moderate opposition of 20 voting yes from 50%
approval, and a hard opposition of 16 from 65%, so bills pass in a new game and start failing
once approval falls below one half.

**Fiscal emergencies**: finances are judged on running costs, leaving out financing and asset
spending (construction, renovation, earthworks and surveys). A government enters an emergency
when its bounded treasury holds less than `EMERGENCY_RESERVE_MONTHS` (3) months of last month's
running spending, unless a running surplus would rebuild 3 months within a year, and leaves it
above 4 months. A bloc with `emergencySupport` (in Buenos Aires, the moderate opposition) then
votes for tax and borrowing bills at any approval, with the reason `fiscal-emergency` and
`emergency: { reserve, spending, net }`; laws still need approval. A city that lost services
recovers through this rule, cuts by decree, transfer agreements and expectations adapting. A
bill records `votesAt`, the session that votes or voted it, and `nextVoteAt`: a failed or lapsed
bill may be sent again at once and is voted then. As each month closes, `governance.fiscal` records
every government with a bounded treasury: `{ net, spending, capital, reserve, reserveMonths,
deficitMonths, emergency }` in centavos. `net` and `spending` are running figures, `capital` what
it paid for assets, `reserveMonths` null when it spent nothing, and `deficitMonths` the month
closes in a row with a running deficit. The votes read the same figures, and each record is sent to the page as a
`fiscal` change.

**Opposition bills** ([ADR-049](../../../docs/adr/civitas/ADR-049-opposition-bills.md)): Realistic plays with `opposition: proposes`, Relaxed and Sandbox with `silent`. Under `proposes`, an
opposition bloc announces a tax bill (`sponsor`, `status: "announced"`) voted at least 30 days
later (`votesAt`). It proposes half a point more after `DEFICIT_CLOSES` (2) month closes in a row
with a running deficit and reserves under 12 months of running spending (`trigger.kind:
"deficit"`, with `deficitMonths`), and half a point less when
approval is under 40% with healthy accounts, never into the red (`"unpopular"`); `effect` gives
the bill's monthly change to revenue and disposable income. A chamber has one opposition bill at a
time, and a tax waits 12 months before another. A bill may be `withdrawn` (`resolved` or
`countered`), `failed`, `lapsed`, or `passed` with `enactsAt` and then `enactedAt`. The executive
may veto a passed bill (`veto-bill`) at the cost of 3 approval points fading over 12 months
(`vetoPenalty` in its opinion); the chamber then votes an override at `overrideVotesAt`, and the
bill is `sustained` or `overridden`.

**Opposition demands** (`demands.ts`): when no tax bill is due, an opposition bloc may demand
one of two laws, both only under `proposes` with a voting legislature.

- **A building for an underserved service.** Each month close counts, per government, the months
  in a row that school seats or one of the six kinds of care left more than 10% of the people
  needing it unserved (`governance.streaks`). After 3 months the opposition proposes the cheapest
  government building that gives the service, at the lot beside a street nearest where residents
  live (`demand: { service, building, site, cost, capacity }`, trigger `unserved`), when the
  unserved fill at least a quarter of it, its cost leaves at least 4 months of running spending in
  reserve, and no demand for that service was decided within a year. A small town is demanded a
  health post, a large city a ward. Capacity already under construction withdraws the bill as
  `resolved`.
- **Once it passes** and the veto window closes, its cost moves to the government's set-aside
  account (`set-aside` in the ledger) and can no longer be vetoed. If within 3 months
  (`demand.buildsAt`) the player adds enough capacity anywhere, or the shortfall ends, the money
  returns (`set-aside-returned`) and the demand settles as `met`. Otherwise the money returns and
  the building goes up at its site, or the nearest accepted lot, and settles as `built`; with no
  lot accepted the bill lapses. Set-asides are financing and leave the running budget alone.
- **Full maintenance.** When a government's own budget funds under 60% of its assets'
  maintenance for 6 month closes in a row (trigger `neglect`), the opposition proposes enacting
  `asset-maintenance/full`, with last month's unpaid maintenance as its effect. Once in force it is
  fixed for a year (`fixedUntil`): until then changing the maintenance policy, even by decree, is
  a bill the chamber votes.
- **A policy residents dislike.** When residents' satisfaction with the approval component a
  numeric policy weighs on is under 35%, the opposition proposes moving its parameter one step the
  way that relieves them (trigger `discontent`), or repealing the policy once the parameter sits
  at its limit: the fuel tax down 0.05 a litre (repealed at 0) and the flat bus fare down 0.05 for
  the cost of living, the health copay down 5 points for care, and the per-student school payment
  up 20 a month for schools. The bill is announced a month ahead, withdrawn once residents are
  content again or the player moves the policy first, voted like any opposition bill, and a year
  passes before another on the same policy. The politics advisor raises
  `politics.opposition-policy` and `politics.opposition-policy-passed`. A parameter with a step
  takes only values on its grid; `enact-policy` refuses others with
  `command.policy-parameter-off-step`.

**Elections** (`elections.ts`): the legislature holds due elections before its weekly session
votes. A scenario chamber's `elections` gives `{ month, everyYears, firstYear, classes,
voteWeights }`; Buenos Aires renews one of two 30-seat classes every October in odd years (in
step with 2025), so each seat serves four years. The executive's bloc takes its government's
approval as its vote share, every bloc keeps a 10% core vote (`CORE_VOTE_SHARE`), and the
opposition splits the rest by its weights (60/40). Seats go by D'Hondt; a tie goes to the larger
share, then the first bloc. At 50% approval the governing bloc wins 15 of 30 (27 in all); at
20%, 6 (18 in all). `elections` keeps `nextAt`, a weekly `projection` and the `last` result,
each `{ at, approval, renewed, blocs: [{ bloc, share, won, lost, seats }] }`, sent with the
`chamber` change. The player's own office is never elected.

## Governance (monthly)

Governments the player does not control follow explainable rules
([ADR-017](../../../docs/adr/civitas/ADR-017-simulated-governments-grow-from-passive-to-strategic.md), rule-based
step). The `governance` system runs monthly in the respond phase and acts for none of them in
sandbox, where the player controls every government.

- **Balance the budget** (bounded treasuries only, borrowing and principal excluded): after 3
  deficit months in a row a government raises its first levied tax by 0.5 point; after 6
  surplus months with reserves above 12 times last month's spending it lowers it by 0.5 point,
  within `MAX_TAX_RATE` (0.5, `taxes.ts`).
- **Tariff relief**: a holder of the infrastructure power over the city enacts the
  cross-subsidy (`householdShare` 0.5) when utility bills exceed 10% of household wages, and
  repeals its own below 5%; it never overrides a tariff another government enacted.

`governance.decisions` keeps the last 24 decisions, each sent to the page as a `decision`
change.

## Environment (daily)

Buildings, generators and traffic emit air pollution and noise
([ADR-039](../../../docs/adr/civitas/ADR-039-emissions-spread-as-derived-fields.md), `pollution.ts`).
Each building type declares `pm25` and `nox` in kg a day and `soundPower` in dB(A) among its
capabilities, which content packs may set; generators and vehicles emit by the litre of fuel they
burn, and motorways and arterials carry through-traffic. Air spreads as a ground-level plume
averaged over wind directions and leaning downwind; noise adds up as energy. The fields sit on
40 m cells, restamped only for sources that changed and never saved, and count in fixed steps so a
field kept up to date equals one rebuilt after a restore.

`exposureAt`, `exposureBySource` (traffic, industry, other), `exposureOf`, `populationExposure`,
`cellOf`, `pollutionOf` and `exposureInCell` read them. The daily `environment` system runs in
the settle phase after extraction and writes `stats.exposure` each month: residents' average
PM2.5, NOx and dB(A).

**Exposure and care** (`exposure-care.ts`, under `exposureCare: counted`): what each home's
residents breathe and hear above the region's background raises their care need by WHO's
figures: 8% per 10 µg/m³ of PM2.5, 2% per 10 µg/m³ of NO₂ (half of NOx near its sources) and 8%
per 10 dB above 53 dB. The city's extra need is capped at 50% and closes 1/24 of its gap to what
today's air and noise would settle at each month, by source, so a factory beside homes shows
over seasons and cleaner air as slowly. Emergencies, hospital beds and intensive care rise by
the full amount, visits and tests by half, operations not at all; the extra care is treated,
referred or left unmet like any other. Why? names it from 2%
(`migration.services.care-exposure`), with the shares from traffic, from industry and power
plants, and from other sources. From 5% the environment advisor warns of the largest source
(`environment.exposure-industry`, `-traffic` or `-other`, industry on a tie), severe from 15%.

## History (monthly)

The `history` system runs after the economy and appends a record of the month just closed to
`world.data.history`: census counts, the month's population flows, the treasury balance, the
income and expenses of the treasury, households and businesses, utility supply and demand, and
demand by zone. Records are kept oldest first and trimmed past `config.historyMonths` (240, a
per-game setting) — [ADR-041](../../../docs/adr/civitas/ADR-041-monthly-history-in-the-world-state.md).

## Diagnostics

Each system reports why it did what it did through `world.report(key, value)`, read with
`simulation.diagnostics()`, which adds sentences built from the records. Records only observe;
no rule reads them, and they are rebuilt after a restore as systems run —
[ADR-042](../../../docs/adr/civitas/ADR-042-runtime-diagnostics-reported-by-each-system.md).

| Record        | When            | What it holds                                                                                                                                                            |
| ------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `development` | daily, per zone | demand, starts by type and, on a day nothing started, a lot survey                                                                                                       |
| `migration`   | weekly          | the arrival cause (chosen, no vacant dwelling, no open job, region pays better), the departure cause (region pays better, savings exhausted) and the numbers behind them |
| `utilities`   | hourly          | supply, demand and imports per network component                                                                                                                         |
| `economy`     | monthly         | the five largest inflows and outflows (`REPORTED_FLOWS`)                                                                                                                 |

The **lot survey** cuts each zone into lots row by row, sized for the zone's smallest type, and
counts each free lot under the first reason it cannot be built: `no-road`, `site`, `no-demand`,
`electricity`, `water` or `funds`, with the load, availability and funds behind them. It caches
its geometry against `world.revision`, which counts tile writes and building additions and
removals, and so costs about 7% of a run.

## Commands

| Command                | Needs power                                                                                                                  | Cost                                                               | Effect                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `place-building`       | by category: education, healthcare, infrastructure (power, water), urban-planning (park), ports (port), else public-spending | construction cost                                                  | a public building on a free, dry, road-free site that meets the type's site requirements                                                                                                                                                                                                                                                                                                                          |
| `build-road`           | transportation                                                                                                               | the design's cost per metre for each new tile                      | an L-shaped road of `design` (a street by default) climbing at most `roadMaxClimb` a tile; clears zoning and trees                                                                                                                                                                                                                                                                                                |
| `upgrade-road`         | the segment's owner                                                                                                          | the cost difference                                                | widens or narrows a segment to another design; refused with `unknown-design`, `segment-not-found` or `not-owner`                                                                                                                                                                                                                                                                                                  |
| `build-line`           | infrastructure                                                                                                               | the design's price per metre, free on tiles already on the network | `{ network, from, to, design? }`: lays a line of any catalog network (power, water, sewer, storm drain) along an L-shaped path, in the network's first design by default; a line drawn to a street joins the one under it; buried designs stop at water, overhead ones cross it, and no line runs under a building; refused with `unknown-network`, `unknown-line-design`, `line-crosses-water` or `line-blocked` |
| `upgrade-line`         | the segment's owner                                                                                                          | the difference per metre when the new design costs more            | relays a segment in another design of its network                                                                                                                                                                                                                                                                                                                                                                 |
| `set-road-toll`        | the segment's owner                                                                                                          | free                                                               | sets what each car and truck pays on a segment, in centavos, or clears it with `null`; refused with `invalid-toll`                                                                                                                                                                                                                                                                                                |
| `transfer-road`        | the segment's owner                                                                                                          | free                                                               | hands a segment and its upkeep to another government                                                                                                                                                                                                                                                                                                                                                              |
| `zone`                 | urban-planning                                                                                                               | free                                                               | sets the zone on every dry, road-free tile, at `density` when given or the zone's lowest tier; a tier the zone can't take is refused as `invalid-parameter`                                                                                                                                                                                                                                                       |
| `set-density`          | urban-planning                                                                                                               | free                                                               | `{ area, density }`: changes the tier of the zoned tiles whose zone admits it, leaving zones, lots and buildings alone; refused with `invalid-parameter` for an unknown tier or `invalid-area` when no tile admits it                                                                                                                                                                                             |
| `set-litter-level`     | urban-services                                                                                                               | free                                                               | `{ district, sweeping?, bins? }`: sets a district's own sweeping or bins at once, without a vote; null returns a level to the city's and a level left out stays. Refused with `litter-off` in a game without litter, or `invalid-litter-level` for a district off the map or a level the city does not offer                                                                                                      |
| `rename-neighbourhood` | urban-planning                                                                                                               | free                                                               | `{ neighbourhood, name }`: renames a neighbourhood; the city never replaces the player's name. Refused with `unknown-neighbourhood`, or `invalid-name` for an empty name, one over 40 characters or one already taken                                                                                                                                                                                             |
| `plat`                 | urban-planning                                                                                                               | free                                                               | `{ area, frontage, depth }`: re-plats the area's unleased lots at `frontage` × `depth` m, each from 5 to 200 m, in an area zoned for one use; refused with `invalid-parameter` or `invalid-area`                                                                                                                                                                                                                  |
| `survey`               | urban-planning or infrastructure                                                                                             | 1,500 per hectare (`survey`)                                       | `{ area }`: reveals every deposit under the area                                                                                                                                                                                                                                                                                                                                                                  |
| `demolish`             | urban-planning (or owning the building); for a road, the road's owner                                                        | free                                                               | removes a building or a road segment; only its owner may remove a road, so the city cannot remove the national highway; with `network`, it lifts only that network's line on the tile, even under a road                                                                                                                                                                                                          |
| `set-tax-rate`         | taxation                                                                                                                     | free                                                               | income or business rate, from 0 to 0.5                                                                                                                                                                                                                                                                                                                                                                            |
| `enact-policy`         | the policy's power                                                                                                           | free                                                               | puts `{ policy, parameters? }` in force for its mechanism, amending one already enacted; refused with `unknown-policy` or `invalid-parameter`                                                                                                                                                                                                                                                                     |
| `repeal-policy`        | the policy's power                                                                                                           | free                                                               | removes the policy enacted for mechanism `key`; refused with `no-policy` when none is                                                                                                                                                                                                                                                                                                                             |
| `borrow`               | —                                                                                                                            | free                                                               | `{ amount, termMonths }`: a loan of `amount` currency units over 12–360 months, disbursed at once, optionally guaranteed by shared revenue; refused with `invalid-loan`, or `in-arrears` while an instalment is past due                                                                                                                                                                                          |
| `repay`                | —                                                                                                                            | the amount                                                         | `{ loan, amount }`: prepays a loan, arrears first; refused with `unknown-loan` or `insufficient-funds`                                                                                                                                                                                                                                                                                                            |
| `propose-agreement`    | a party to it                                                                                                                | free                                                               | `{ kind: "transfer", payer, payee, amount, months }`: a monthly transfer between governments; a simulated counterparty answers at once                                                                                                                                                                                                                                                                            |
| `respond-agreement`    | the other party                                                                                                              | free                                                               | `{ agreement, accept }`, for the side the player answers (in sandbox)                                                                                                                                                                                                                                                                                                                                             |
| `terminate-agreement`  | either party                                                                                                                 | free                                                               | `{ agreement }`: ends an agreement in force; refusals for these three: `invalid-agreement`, `unknown-agreement`, `not-a-party`                                                                                                                                                                                                                                                                                    |
| `veto-bill`            | the executive                                                                                                                | 3 approval points, fading over 12 months                           | `{ bill }`: vetoes a passed opposition bill before it is enacted; the chamber votes an override                                                                                                                                                                                                                                                                                                                   |
| `contract-provider`    | the provider's regulator                                                                                                     | free                                                               | `{ provider, operator }`: `private` moves the provider's account and its buildings to the city's businesses, which then pay wages and upkeep; refused with `unknown-provider`                                                                                                                                                                                                                                     |
| `renovate`             | the building's owner, or a government with its category's power over a public building                                       | the renovation share × the new construction cost                   | `{ building }`: re-records today's technologies; refused with `nothing-to-renovate`, `technology-unavailable`, `unknown-building` or `unauthorized`                                                                                                                                                                                                                                                               |
| `grade`                | urban-planning or infrastructure                                                                                             | earthworks and reclamation                                         | cuts or fills every tile of an area to one height                                                                                                                                                                                                                                                                                                                                                                 |

Every enactment, decree or law, takes effect at once until institutions land. The economy
bills electricity and water through `utilityTariff`: a flat policy charges every account its
rate, a cross-subsidy charges households `tariff × householdShare` and businesses
`tariff × businessMultiplier`, and with no policy in force the scenario's prices apply.

A command the page sends for a government the player does not control is refused by the host
with `not-controlled`: in the `municipal` mode the player controls only their own government,
in `sandbox` every one. Every command also checks that each tile lies inside the actor's
jurisdiction: its own
territory's mapped tiles and those of every territory inside it.

A building type whose required technology the current era has retired is refused as
`technology-unavailable` when `retireTechnology` is `by-era`
([world-model.md](./world-model.md#technology)).

### Co-funded works

`place-building`, `build-road`, `upgrade-road`, `build-line` and `upgrade-line` take
`funding: { government, share }[]`
([ADR-031](../../../docs/adr/civitas/ADR-031-fiscal-federalism-transfers-and-public-debt.md)):
other governments that pay part of the cost. The actor still needs the power and the
jurisdiction, and pays the rest; the plan's `cost` is the actor's own part. Each share lies
between zero and one, the shares add up to less than one, and each funder's part is rounded down
to whole centavos. As the work starts, each funder pays its part to the actor under
`co-funding`, and the actor pays the builders in full. Funders answer at once:

- a government the player controls pays what its treasury holds;
- a simulated government pays when twelve months of last month's running surplus cover its part
  and it is in no fiscal emergency, and otherwise refuses with both figures
  (`funder-no-surplus`);
- the nation funds cities through grants and transfers and agrees to no single work
  (`funder-national`).

A refusal is `unfunded-share`; a share outside that range, shares of the whole cost or more, the
actor funding itself or a funder named twice is `invalid-funding`. Both sides keep `co-funding`
out of the running budget, with construction, so a share neither hides a deficit nor triggers an
emergency.

### Site checks

`checkSite` validates a footprint in order: on the map, inside the jurisdiction (skipped for
developers, who build on zoned land), on land, off roads, clear of buildings, then the ground
the type's `site` names. A failure names its cause:

| Code                     | Cause                                                                                                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `uneven-ground`          | the footprint's heights differ by more than `maxSlope`, or a road climbs more than `roadMaxClimb` (2 m) between consecutive tiles |
| `elevation-out-of-range` | a footprint tile lies below `minElevation` or above `maxElevation`                                                                |
| `needs-coast`            | no tile beside a `coastal` footprint is sea                                                                                       |
| `needs-water`            | no tile beside a `waterside` footprint is water                                                                                   |

A refusal that measures something also carries `detail`: `{ measured, allowed, unit, at? }`,
with `unit` `"m"` or `"centavos"` and `at` the tile that decided it. Slope, road climb, site height,
grade range, fill under water and insufficient funds all attach one, so the UI can show, for
example, that the ground falls 4 m where 2 m is allowed.

### Grading

`{ type: "grade", actor, area, elevation }` sets every tile of `area` to `elevation` metres,
rounded to the nearest elevation step. For each tile:

```text
land:   cost = |newHeight − height| × tileArea × earthworks
water:  cost = (reclaimedWaterDepth + newHeight − surface) × tileArea × reclamation
```

`tileArea` is `tileSizeMeters²` (100 m²). Water is reclaimed only when the fill rises above its
surface, counted from a bed `config.reclaimedWaterDepth` (4 m) below it, and becomes grass. Tiles
already at the height cost nothing, and graded tiles lose their trees. The actor pays the
external market under `earthworks`.

Grading is refused with `occupied` under any building or road, with `elevation-out-of-range`
below sea level, above the layer's highest height (510 m at 2 m steps) or when the fill would
not rise above the water, and with `insufficient-funds` when the actor cannot pay. A refused
grade changes nothing.

### Shaping ground

`{ type: "shape-ground", actor, area, mode, elevation?, edge? }` reshapes a dragged area: `level`
sets it to `elevation` (usually the pressed tile's height), `raise` and `lower` move every tile a
2 m step keeping its shape, and `flatten` sets it to the average height of its land. Roads,
buildings, water that stays water and land the actor does not govern keep their height, and the
rest ramps a step a tile to meet them, so streets and lots stay within a step of the ground
beside them. Digging stops a step above water beside it, so the river stays in its bed, and at
the water table; tiles held there are listed as `river` or `groundwater`.

The edge decides how the area meets the ground round it. With `slope`, the default, the ground
outside slopes a step a tile back to its height, so a new level never leaves a cliff. With
`wall`, a retaining wall stands at every edge where the area and its neighbour end two or more
steps apart, as tall as the difference, and the land beyond stays as it is, so a tight lot can be
raised or cut beside a road or building without taking more land. A wall is wherever two
neighbouring tiles stand two or more steps apart, so nothing new is saved.

Earth cut and used as fill within the job costs the earthworks price a m³, and earth brought in
or hauled away 5/3 of it, so flattening is the cheapest way to make a pad. Water filled above its
surface costs the reclamation price, underground lines re-laid where ground moves more than a
step cost their own price a metre, and a wall costs 400 per m² of face on top of the earthworks.
The preview's `shape` lists the slope's tiles, the area's held tiles with their reasons, the m³
cut, filled and reclaimed, the metres of line re-laid, and with a wall `wall: { length, face }`
in metres and m². Shaping is refused with `occupied` when no tile of the area could move and with
`nothing-to-shape` when the ground already has that shape.

### Canals

`{ type: "dig-canal", actor, path, width }` digs a stage of canal along a drawn path of tiles,
2 to 5 wide, with one end touching the river, the estuary or a canal already dug. Its tiles turn
to water at once, a step below the open water they join or level with the canal they extend, so
riverside sites, flood risk and shore land value follow the new water. It costs the earth cut and
hauled away, 250 per metre of lined bank on each side, and the province's 20,000 permit, granted
at once; it is refused, naming what is in the way, across a street, a building or land the city
does not govern.

A canal with one mouth is an inlet: its water stands still and fouls towards 20 mg/L, about two
thirds of the way in a year, and its banks, intakes and parks feel that water. A later stage
reaching open water again gives it a second mouth, and it flows with the river. An inlet from the
estuary stands at sea level and carries salt to wells near it. The preview's `canal` gives its
level, mouths, joins, whether it is still or salty, the earth cut and the bank; the river report's
`canals` gives each canal's tiles and mouths, and a still one's mg/L and grade.
