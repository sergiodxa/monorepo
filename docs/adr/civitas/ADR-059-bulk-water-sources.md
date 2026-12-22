# ADR-059: Bulk Water Sources

## Status

**Accepted** - 2026-12-22

## Background

A city's water comes from 150 m³-a-day river pumps and 80 m³-a-day wells. River pumps share
30% of a month's river flow, so a dry month cuts them all, and wells draw the aquifer down
faster than rain refills it. A city of 25,000 already outgrows the river, and a city of millions
would need tens of thousands of pumps. The user approved a table of larger sources on
2026-12-22.

## Context

- A resident uses about 0.4 m³ a day, homes and workplaces together.
- The game's tariffs read as US dollars: water sells at 1.4 a m³ and electricity at 0.18 a kWh.
  The power table ([ADR-058](./ADR-058-large-power-supplies-and-how-they-deliver.md)) prices
  supplies at real cost, so water does too.
- Real treatment plants cost about 1,300 per m³ a day of capacity for a small module, falling
  to about 400 for the largest works. Buenos Aires draws 5–6 million m³ a day from the estuary
  through three plants.
- Lines cap what they carry: a water main 30,000 m³ a day a segment, a trunk main 300,000.
  A building meets the lines at one node, so its output leaves over the segments at that node.
- [ADR-036](./ADR-036-seasonal-climate-and-water-sources.md) makes the estuary an unlimited
  intake: a coastal source draws its whole capacity whatever the river does.

## Decision

### The sources

Costs are spread over a 40-year life (60 for a dam) at 6%, with plants running 80% full and
electricity bought at 0.14 a kWh. Payback is the build cost over a year's margin at 1.4 a m³ and
80% use.

| Source                           | m³ a day       | Build                        | Run per m³   | Total per m³ | Land               | Payback   | In a drought            |
| -------------------------------- | -------------- | ---------------------------- | ------------ | ------------ | ------------------ | --------- | ----------------------- |
| River pump (today)               | 150            | 12,000, at once              | upkeep 600   | —            | 2×2 on the bank    | —         | shares the river        |
| Well (today)                     | 80             | 9,000, at once               | upkeep 300   | —            | 1×1                | —         | follows the aquifer     |
| Estuary plant, starter module    | 10,000         | 13 M, 6 months               | 0.15 + 0.06  | 0.45         | 4×4 on the coast   | 3.7 years | unaffected              |
| Estuary plant, small             | 25,000         | 25 M, 1 year                 | 0.12 + 0.06  | 0.41         | 6×6 on the coast   | 2.8 years | unaffected              |
| Estuary plant, large             | 250,000        | 137 M, 2 years               | 0.07 + 0.06  | 0.25         | 16×16 on the coast | 1.5 years | unaffected              |
| Estuary waterworks               | 1,000,000      | 400 M, 4 years in two halves | 0.05 + 0.06  | 0.20         | 30×30 on the coast | 1.1 years | unaffected              |
| Regional supply, 50,000 (10 km)  | 50,000         | 13 M, 1 year                 | buys at 0.60 | 0.69         | right of way + 4×4 | 1.2 years | the province cuts ≤ 20% |
| Regional supply, 200,000 (10 km) | 200,000        | 33 M, 1.5 years              | buys at 0.60 | 0.66         | right of way + 4×4 | 0.7 years | the province cuts ≤ 20% |
| River reservoir                  | 2 M m³ stored  | 12 M, 2 years                | 0.03         | 0.40         | 16–70 ha flooded   | ~4 years  | built for it            |
| Storage tank                     | holds 5,000 m³ | 2 M, 3 months                | —            | —            | 4×4                | —         | covers a few days       |

- **Estuary plants** draw from the sea beside them, with power for treatment and pumping at
  0.4 kWh a m³. Their monthly upkeep is the operation and maintenance at 80% use. They need the
  same pumping technology as today's pump, so a city can build one from the start.
- **Today's pumps and wells keep their prices.** They are a fifteenth of a real small work's
  cost per m³, which keeps a new city's start cheap; the user chose to keep it.
- **Regional supply** comes from the province by aqueduct, under an agreement
  ([ADR-031](./ADR-031-agreements-between-governments.md)). The trunk main is priced by its
  length from the map's edge; the price per m³ is the agreement's. In a regional drought the
  province delivers up to 20% less.
- **The river reservoir** floods land the player picks. Before confirming, the game shows the
  area and everything it would drown, and says so when homes are among them. It fills in wet
  months and raises the river pumps' allowance in dry ones.
- **The storage tank** adds no water. It covers hourly peaks and a few days' outage.

### The reservoir

The reservoir is an embanked basin, which suits the flat pampas better than damming the river's
narrow valley. It may lie beside the river or anywhere within 5 km of it, inside the city's
limits.

- **Marking it out.** The player drags a rectangle of land. The embankment's
  crest stands 15 m above the rectangle's lowest ground, and the water rises to it. On a valley
  side it floods the low part, and the slope above the crest is a dry bank inside the ring. A
  crest only a few metres high would flood almost nothing on the map's valley sides, which rise
  about 2 m a tile. The rectangle may not hold water or touch only the sea. It must hold at
  least 100,000 m³ and ring at most 20,000 tiles, about 200 ha.
- **Fed from the river.** A basin away from the river is filled by a trunk main buried in a
  straight line from the nearest river bank to the basin's edge. It costs what a trunk main
  does, 35 per metre, and pays right of way where it crosses land the city does not govern.
  The river runs 2–5 km from the start area on the full map, so without a feeder a town would
  have to buy that much land before it could build any reservoir. With one, a town of
  10,000–50,000 can build inside its first limits:

  | Basin, tiles | Holds        | Releases a day in a drought | Basin + feeder |
  | ------------ | ------------ | --------------------------- | -------------- |
  | 10×10        | 150,000 m³   | 1,700 m³                    | ≈1.05 M        |
  | 20×20        | 600,000 m³   | 6,700 m³                    | ≈3.75 M        |
  | 40×40        | 2,400,000 m³ | 26,700 m³                   | ≈14.5 M        |

  The river alone carries about 2,300 m³ a day through a drought, enough for about 6,000
  residents.

- **What it costs.** 6 per m³ it holds, so 2 M m³ costs the table's 12 M. On the full map's
  flat land near the river mouth that is about 16 ha; on a valley side, more land for the same
  water. The works take two years, and upkeep is 5,000 a month.
- **What it drowns.** Before anything is built, the survey lists every building, road tile and
  line tile on the land, and the homes and residents among them. The build is refused while
  homes are among them, until the player confirms flooding them. Another owner's building takes
  the urban-planning power; another government's road or line refuses the build.
- **How it runs**, each month when the river's allowance is set:
  - When the river pumps want more than the river allows, each reservoir releases what it
    holds, no faster than its full basin spread over a 90-day dry season. The pumps' allowance
    rises by what it releases.
  - Otherwise it fills from what the pumps leave, plus a tenth of the river's flow held back
    from the flood.
  - Developers plan on the river's firm allowance plus every working reservoir's dry-season
    release.
- **On the map** the reservoir is a building whose footprint is the area the player marked, so
  demolishing it drains the land and saves need no terrain change.

### The storage tank

- **What it is.** A 4×4 tank holding 5,000 m³, for 2 M over three months, with upkeep of 2,000
  a month. It sits on the water mains like any other water building, and the water menu lists
  it with the sources.
- **When it gives water.** Each hour the tank is a source on its network, drawn on after every
  other source and after regional supply. It gives water only when those fall short: a pump
  breakdown, a power cut that stops the pumps, or a dry month. It can give its whole store in
  about six hours.
- **How it refills.** It refills from what its own network's sources had to spare that hour,
  never from regional supply, filling in about twelve hours. A new tank starts empty.

### Regional supply

- **The agreement.** The city asks for 50,000 or 200,000 m³ a day, for 1 to 30 years. The seller
  is the government holding the land along the map's edge, where every aqueduct enters: the
  province, the same one that sells the city land. A map the city fills is sold to by the
  government above it. The seller accepts and charges 0.60 for each m³ delivered, billed
  monthly. A city holds or asks for one such agreement at a time.
- **The station.** A 4×4 reception station receives the water. A trunk main is buried to it in
  a straight line from the map's nearest edge, and the station's price includes the main at
  1,200 a metre for the small one and 3,000 for the large. Over 10 km that comes to the table's
  13 M and 33 M, plus the right of way where the main crosses land the city does not govern.
- **When it gives water.** The station supplies only while the agreement is in force, and never
  more than the agreed volume across the city's stations. It is drawn on after the city's own
  sources and before the regional import, so the bill covers only what those leave short.
- **In a drought.** A month with half its normal rain or less cuts deliveries by the agreed 20%.
  A wetter month cuts less, and none at normal rain or more.

### The waterworks in two halves

The waterworks are placed as their first half: 30×30, 500,000 m³ a day, 200 M and two years.
Once it works, the player expands it into the full works for the other 200 M and two more years.
While the second half is built, the first keeps supplying at its own output; when it is done,
the works deliver 1,000,000 m³ a day. The full works cannot be placed new.

A building type names the type it grows into as its `expansion`. An upgrade to that type leaves
the building working as it is, marks it `expanding`, and a scheduled event turns it into the new
type when the construction days are up.

### Delivery

- The large plant's 250,000 m³ a day fits one trunk main.
- The waterworks are a major supply under
  [ADR-058](./ADR-058-large-power-supplies-and-how-they-deliver.md): they meet the lines at
  every node along their edge, so their output leaves over every trunk main that touches them.
  Four trunk mains carry the full works.

### Saves

Saves move to version 48 for the estuary plants and to version 55 for the reservoir, and to version 57 for the tank, and to version 58 for regional supply. Each time,
an existing game gains the new water types in its content and keeps every pump and well as it
was.

## Consequences

### Positive

- A coastal city grows past 25,000 without depending on the river's month.
- Four waterworks supply ten million residents, about Buenos Aires' own arrangement.
- Water is cheap to run and costly to build, which makes the waterworks a decision to plan
  years ahead.

### Negative

- A city without a coast relies on regional supply or a reservoir, both slower or dearer.
- The starter module is a large outlay for a town of 25,000: about a few months of its budget.

### Neutral

- Plants pay back within 1–4 years at 1.4 a m³, so the tariff could fall to about 0.8 with
  plants still paying back in 3–6 years.

## Alternatives Considered

### A water tunnel design

A third water design carrying 1.5 million m³ a day would let the works leave one node. Delivery
along a major supply's edge solves the same limit for power and water with one rule.

### Repricing pumps and wells to real cost

About 150,000 and 100,000 would match real small works, but would change every early game.

## References

- [ADR-031](./ADR-031-agreements-between-governments.md),
  [ADR-036](./ADR-036-seasonal-climate-and-water-sources.md),
  [ADR-040](./ADR-040-sanitation-and-stormwater-as-a-utility.md),
  [ADR-058](./ADR-058-large-power-supplies-and-how-they-deliver.md).

## Notes

The user approved the table on 2026-12-22: estuary plants first (the starter module, small,
large and the waterworks in two halves over four years), then regional supply by agreement with
the province, then the tank and the reservoir, each shipped on its own; pumps and wells at
today's prices.
