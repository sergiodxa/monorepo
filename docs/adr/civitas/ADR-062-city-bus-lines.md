# ADR-062: City Bus Lines

## Status

**Accepted** - 2026-12-22

## Context

[ADR-021](./ADR-021-buses-and-commuter-rail-as-transit-lines.md) designed transit as
frequency-based lines inside the travel model. The engine has since changed: travel is measured
between districts (one transport chunk each), the peak hour is assigned weekly, and a large city
routes its far trips from one junction per district over the week
([ADR-056](./ADR-056-traffic-and-travel-times-for-large-cities.md)). The user settled three
choices for the first transit step:

- the player draws lines, and a "Suggest a line" button proposes the next one;
- one flat fare for the whole city, chosen by policy;
- a bus runs whether or not it is full, so an empty line adds traffic.

A city without lines must play exactly as before, old saves included, and those saves must be
able to build lines.

## Decision

### Lines, stops and depots

- **A depot is a building** (`bus-depot`, category `transport`, power `transportation`) with
  12 mechanics' jobs, 2k upkeep a month and 40 `busBerths`. The fleets of the lines it runs
  must fit its berths.
- **A line is drawn through waypoints**: road nodes in order. Its route is the fastest
  free-flow road path through them. Stops are placed at both ends, and between them at the
  nodes nearest to even spacing of at most 400 m. No two stops stand closer than half that
  spacing, so a 500 m line stops at its ends and near its middle. A line runs 1 to 20 buses an
  hour each way at the peak, and half that for the 14 off-peak hours.
- **Commands**: `create-bus-line`, `edit-bus-line` and `remove-bus-line`. Buses a line newly
  needs are bought with the command, at the catalog's diesel bus price. A removed line's buses
  sell back for a quarter of their price. The refusals are `no-depot`, `depot-full`,
  `stop-off-network`, `route-unreachable`, `invalid-frequency` and `unknown-line`.
- **Preview**: a draft line's route, stops, length, round-trip minutes, buses, purchase,
  monthly running cost (crew, fuel, maintenance and renewal), expected riders and fares, how
  full it would run, and which of its segments traffic slows, all measured against the week's
  other lines, so the line tool can show it while the player draws.

### Suggest a line

The page asks the worker with `suggest-bus-line`. The answer is `bus-line-suggestion`: waypoints,
buses an hour and the same preview a drawn line gets, or null. The player accepts it as drawn,
moves its ends, or ignores it.

1. **Corridors.** Every pair of districts 2 to 30 free-flow minutes apart that no line joins yet
   is scored by its commuting drivers, both ways, after the buses already running take their
   share. The four busiest are kept, each district the end of one at most, so the candidates
   spread over the city.
2. **Candidates.** Each corridor is previewed as a line between its districts' junctions at 6
   buses an hour. Its frequency is then set to seat the riders it would draw at its busiest leg,
   between 2 and 20, and it is previewed again at that frequency.
3. **Choice.** The suggestion is the candidate with the most riders for its monthly running
   cost. A candidate with fewer than 200 riders a day is dropped, so a town too small for buses
   gets no suggestion. Ties fall in district order, so the same city always gets the same
   suggestion.

Corridors are ranked by drivers times minutes, so a long busy corridor outranks a short one. On
the 100k fixture a suggestion takes about 0.1 s. Accepting them one after another gives five
lines before nothing reaches 200 riders. On the 1M fixture twenty accepted lines run 4–7 km each.

### Depot

A line names its depot or leaves it to the engine, which takes the operator's finished depot with
the most free berths, the lowest id among equals.

### The week's service

At each week's start, before traffic assigns the week, the service of every line is frozen in
`transit.service`:

- its riding minutes between stops, at the last peak flows with every bus on the road;
- its round trip, and the frequency its fleet sustains. Buses a line lacks are bought then, as
  far as the operator can pay.

Every reader that week reads that frozen service: traffic, riders, the buses on the roads, and
land value. A game saved mid-week plays on exactly as the running one.

### Mode choice

- **Bus minutes** come from one search per district over a graph of stops. Commuters walk up to
  800 m from a district's centre, board for half a headway plus a 5-minute change penalty
  (the first boarding's penalty is taken back), ride, alight free and walk on. The fare counts
  as minutes at 0.07 a minute. A trip that only walks is no bus trip.
- **Walking and waiting count double.** A minute walking to the stop or waiting weighs twice a
  minute riding, the usual weight in transport appraisal. Short trips, mostly walk and wait, win
  few drivers, and long ones win most.
- **Who rides.** Drivers, and, with the setting `transitRiders` at `everyone` (the default), the
  40% of commuters the traffic model leaves out of cars. Half of those walk at 4.8 km/h and half
  cycle at 15 km/h; each chooses by the same logit between the bus and their own minutes along
  the road. With `drivers`, as games saved before version 66 play, only drivers ride and every
  rider is a car trip saved.
- **Drivers choose by logit**, at 0.1 a minute of difference, between that and the car's
  congested minutes plus its running cost per km and a 0.8 trip cost. Each pair of districts
  keeps the drivers who stay in the car, `1 − share`. With no line serving a pair, everyone
  stays.
- **Room aboard**: a line's busiest leg carries 60% of its peak hour's riders one way. When
  that exceeds its buses' capacity, every pair riding it loses the same share of its riders to
  the car. Those riders are counted on the line their trip ends on.
- **Riders a day** are counted at the week's start from the same gravity model traffic uses.
- **Load**: a line runs `empty` below 30% of its seats on its busiest leg at the peak, `full`
  from 90%, and `fine` between. It is the player's cue to change the frequency.

### Effects

| What              | How                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Car traffic       | Traffic multiplies each pair's drivers by the pair's car share, in both the exact and the junction assignment.           |
| Buses on the road | Each bus takes 3 passenger-car units of capacity from every segment of its route, each way, at the peak.                 |
| Road wear         | A segment wears from its car flow plus its buses.                                                                        |
| Fuel              | Fewer car-km means less household fuel. Buses buy diesel at the pump through the operator, with the fuel tax or subsidy. |
| Land value        | Access to jobs uses the cheaper of car and bus for each pair, as minutes saved.                                          |

### Money

Monthly, for each line, at the week's service:

| Flow        | From → to             | Reason                                                                         |
| ----------- | --------------------- | ------------------------------------------------------------------------------ |
| Crew        | operator → households | `transit-wages`: driver hours, plus 0.5 staff per bus owned at 1.2 basic wages |
| Fuel        | operator → pump       | `transit-fuel`: bus-km × 0.4 L                                                 |
| Maintenance | operator → outside    | `transit-maintenance`: 0.2 a bus-km in repairs, 0.35 in overheads              |
| Renewal     | operator → outside    | `transit-vehicles`: each bus owned, its price over 12 years                    |
| Fares       | households → operator | `transit-fares`: rides a day × 22 days × 0.8 of the fare                       |
| Buses       | operator ↔ outside    | `transit-vehicles`: on purchase and resale                                     |

- **Drivers** are paid for vehicle-hours × 1.35, for shift changes, breaks, depot runs and cover
  for leave and sickness: about 2.5 drivers for a bus on the road all day. Each earns 1.5 times
  the basic wage's hourly rate.
- **Running time** is the congested road minutes, 0.5 minutes boarding and 0.3 minutes slowing at
  each stop, and a layover over the round trip of 3 minutes or a tenth of the trip, whichever is
  longer. That gives about 15–18 km/h on clear streets.
- **The fleet** is the buses in service plus 10% spares, rounded to whole buses: a line of up to
  four buses keeps none, and one of five to fourteen keeps one. Berths and the purchase count
  the whole fleet. A 500 m line at a bus every 10 minutes takes one bus.
- **Overheads** (insurance, ticketing, cleaning and administration) are 0.35 a bus-km, so they
  grow with the service: a town's one short line carries a fraction of a wage, a big network an
  operator's offices.
- **Reduced fares:** children, students and pensioners ride cheaper or free, so an average ride
  pays 0.8 of the fare.
- **Cost structure:** on the ten-million fixture a bus-hour costs about 3 times a driver's hourly
  pay: 55% crew, 20% upkeep and overheads, 13% renewal and 12% fuel. At the default fare its 68
  lines cover 49% of their cost, and a dense grid of full lines on the million fixture about
  110%: busy lines pay, and the default fare carries a social subsidy.

- **The fare is a policy**: `transit-fares/flat` (`perTrip`, 0.6 by default) or
  `transit-fares/free`. With neither in force, 0.6.
- **The subsidy** is what the operator pays beyond the fares. Each line keeps its last month's
  figures for the line and depot cards.

### The transport advisor

The transport advisor proposes lines and passes on riders' complaints; there is no plain
"suggest" button.

- **Line numbers.** Lines are numbered in the order they are built ("Line 7"). A name the player
  gives is shown after the number ("7 - Centro"). A line saved before numbering reads its number
  from its id.
- **Complaints**, read each day from what the week saved, so a game loaded mid-week reports the
  same:
  - `transit.line-full`: the line runs full and leaves more than a tenth of its riders at stops.
    It names the riders left behind a day and the buses that would seat them at 90% load.
  - `transit.line-empty`: the line runs below 30% load. It names its riders and the buses it
    could drop and still run at 60% load.
  - `transit.line-late`: the peak adds more than a fifth of the round trip, or 10 minutes,
    whichever is larger.
- **Proposals.**
  - Once a month, at noon on the month's second day, the advisor sizes the busiest corridor not
    yet proposed. When its line would
    carry at least 200 riders a day, she proposes it (`transit.corridor`, with the neighbourhoods
    at its ends, the drivers it would take off the road and the minutes by car). The waypoints and
    frequency go to the page as a draft.
  - A proposal stays open until a line serves the corridor or the player turns it down.
  - A corridor once proposed comes back only when its drivers grow by half.
  - On request she answers with the best line, or with why there is none (`transit.no-corridor`:
    no depot, nothing busy enough, or every busy corridor served).
- **Cost.** The monthly check sizes one corridor with one preview, about 1.4 s at 10M with 68
  lines, away from the hour the month and the week start.

### Saves

Version 66 adds the setting `transitRiders`: new games let everyone ride, and older saves keep
`drivers`, so their riders and fares stay as they were until the player switches it.

Version 64 adds the core pack's transport types to a save's building catalog, so an old city can
place a depot. `transit` is optional and stays absent until the first line, or until the advisor
proposes one, so a city without lines saves and plays as before. Line numbers, wanted riders,
lateness and the advisor's proposals are optional fields; a save without them reads as unnumbered
lines with no complaints and no proposal yet.

## Consequences

### Positive

- **A good network shortens commutes.** On the 10M fixture its 68 lines bring the average
  commute from 27.5 to 24.3 minutes, with 13.9% of commuters aboard, most of them people who
  would otherwise walk or cycle for 49 minutes.
- **Buses pay for themselves where they run full.** On the 100k fixture, 11 short lines cut
  commuting car-km and peak vehicle-hours by a third, for a monthly surplus at the default fare.
- **The player sees the whole cost**, crew wages included, before drawing a line.
- **One model serves later modes.** A tram, metro or train is another vehicle and right of way
  on the same stop graph.

### Negative

- **Approval does not see commutes.** Opinion has no commute component, so buses move approval
  only through street wear. A commute component is its own step.
- **Riders are counted on their last line**, and room aboard is checked per line, not per leg.
- **People without a car never take a car.** They choose between the bus and walking or cycling
  only; lifts and car ownership wait for a choice among all modes.
- **Crews are paid, not hired.** They take no jobs from the labour force yet.

### Neutral

- Routes follow free-flow times when drawn, and keep them until redrawn.

## Alternatives Considered

### Per-line fares

ADR-021 chose a fare per line. The user chose one city fare, which a policy expresses without a
fare field on every line.

### Counting a bus only once it carries riders

- **For**: a new line never makes traffic worse.
- **Against**: the user chose realism. An empty bus still takes road space, which is the reason to
  draw lines where people travel.

## References

- [ADR-021](./ADR-021-buses-and-commuter-rail-as-transit-lines.md),
  [ADR-056](./ADR-056-traffic-and-travel-times-for-large-cities.md).
