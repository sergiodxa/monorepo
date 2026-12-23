# ADR-056: Traffic and Travel Times for Large Cities

## Status

**Accepted** - 2026-12-22

## Background

[ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md) assigns the morning
peak once a week: every home routes its commutes over its own shortest-path tree, averaged over
four rounds, and district travel times come from one tree per district.
[ADR-052](./ADR-052-a-city-of-ten-million.md) found that this is the first thing to stop play:
at one million residents a weekly tick took minutes. The budget is about one second of engine
time per simulated day and no tick over 100 ms.

## Context

- Measured cost of the exact assignment, per week: 575 ms at 100,000 residents, 35 s at one
  million, 17 s on the congested 3-million-resident tall city. District travel times took 11 s
  at one million.
- Below about 20,000 residents the exact assignment costs tens of milliseconds, and its results
  are what saves and tests already hold.
- Readers need travel times to follow the roads at once (a cut road strands districts now), but
  flows and congestion may lag by up to a month.

### The yardstick

Comparing an approximation with the exact assignment street by street is misleading. On a grid
many routes cost the same, and in congestion four averaging rounds do not settle, so the exact
assignment itself moves a lot when its inputs barely change. Nudging every street's minutes by
up to 0.1% moves the exact assignment's own flows by:

| On the avenue fixtures                      | 1M    | 3M tall (congested) |
| ------------------------------------------- | ----- | ------------------- |
| Avenue flow, share misplaced                | 0.197 | 0.270               |
| Busiest streets (over 90% of capacity) kept | none  | 65%                 |
| District minutes, p95 change                | 0.12% | 6.1%                |
| Vehicle-km by 16-tile area, share moved     | 0.15  | 0.21                |
| Local streets, share misplaced              | 0.17  | 0.67                |

An approximation passes when it stays within this spread. The fixtures are the 1M and 3M tall
benchmark cities with every fourth grid line made a four-lane avenue, so main roads exist.

## Decision

### Travel times are measured a few districts an hour

When districts × road nodes exceed 2,000,000 (about a city of 150,000 to 200,000), the `travel`
system measures district travel times from a snapshot of the network, enough districts each hour
to visit about 100,000 nodes, and readers keep the last finished measurement. A measurement
restarts once if the network changes size before half its districts are done, so it always
finishes within one and a half rounds, about nine days at one million. Smaller cities measure on
demand from the current roads, as before. A save keeps the snapshot and the measurement under
way.

Each link in the snapshot also keeps its minutes on empty roads, and every route measured adds
them up beside its congested minutes. Congested less free minutes is what jams cost a trip, at any
city size, with no second measurement. A snapshot saved before this keeps no free minutes and
reads as unjammed until the next one is taken.

### Commute minutes

`commuteMinutes(world)` gives each home district's average one-way commute, door to door by the
clock, for residents' opinion of their commute:

- **Who goes where:** commuters spread over the city's jobs by the gravity model traffic uses.
- **Drivers:** 60% of commuters, less those the bus takes. They count congested road minutes plus
  5 minutes walking to the car and parking.
- **Bus riders:** they count the walks, the wait and the ride of the trip they choose.
- **Everyone else:** half walk at 4.8 km/h and half cycle at 15 km/h, along the road; where
  everyone may ride the buses, each takes the bus when it suits them better.
- **Trips within a district:** two thirds of its side.
- **Jams:** the minutes congestion adds to drivers are reported apart, as `jammed`, so the opinion
  can weigh them more.

On the fixtures it reads 6.8–8.6 minutes at 100,000, 14.1 at one million and 27.5 at ten
million without buses, 24.3 there with its 68 lines, and 0.03 and 0.24 jammed minutes at one
and ten million. It reads travel and bus times already measured, costing 11 ms at 100,000 and
about 290 ms at ten million, and is read once a week.

### Traffic is assigned by junction above 20,000 residents

- **Method.** Each district's far trips and its trips to the regional entry leave from one
  junction: its node on the widest road below a highway, nearest the district's centre. Each
  home's leg to that junction follows its own shortest streets, loaded back along the junction's
  tree. Trips within the district route exactly from each home, stopping once the district's
  jobs are reached or 500 nodes are settled; trips to jobs that search has not reached leave by
  the junction with the far trips, so congestion cannot spread one home's search over the city. A district with no road node of its own routes its homes one by one. A
  district whose widest open road is a street takes the nearest main road it can reach in an
  adjoining district, and a closed road never counts as a main road.
- **Over the week.** At a week's start the run freezes the network, where trips start and end,
  each district's junction and the gravity model's column weights. Each hour routes an even share
  of the districts, so no hour does more than its share. Each district's trips that hour are its
  column weights times `exp(−β × minutes)` from the travel times then, scaled to its total, which
  equals the doubly constrained model while travel times hold. The last of the week's hours
  finishes its routing, and flows publish at the next week's start.
- **Averaging.** One round a week, warm-started from the last flows, with weight
  `max(1 / rounds, 0.2)`. From cold that is all-or-nothing, then plain successive averages, then
  a steady 0.2.
- **Switching.** A city switches to junctions at 20,000 residents and back only below 15,000, at
  a week's start.
- **Car-km.** Trips routed whole count their tree distance. Far trips count the junction's route
  length scaled by a sample: each round one district in eight also routes one home, picked by
  share, over its own tree; the ratio of those homes' lengths to their junctions', averaged like
  the flows, corrects every far trip.
- **Saved.** The method, the last flows by direction and segment, the rounds behind them, the
  length samples, and a week under way: its frozen inputs, units routed, flows and partial load.
  A save and load halfway through publishes what an unbroken week does.

### Results

Against the exact assignment on the same fixtures, after settling:

|                               | Nudged exact, 1M | Junction, 1M | Nudged exact, 3M | Junction, 3M |
| ----------------------------- | ---------------- | ------------ | ---------------- | ------------ |
| Avenue flow error             | 0.197            | 0.190        | 0.270            | 0.24–0.26    |
| Busiest streets kept          | none             | none         | 65%              | 72–73%       |
| District minutes, p95         | 0.12%            | 0.12%        | 6.1%             | 4.9%         |
| Local streets                 | 0.17             | 0.48         | 0.67             | 0.60         |
| Repair-bill index (exact = 1) | 0.996            | 1.009        | 0.938            | 1.042        |
| Car-km                        | ±0%              | −2 to −3%    | ±0%              | −3%          |

- **Local streets at one million carry more than they should** (0.48 against 0.17): homes reach
  their junction over them. Their flows stay far below capacity, and the repair bill stays within
  1% of the exact one, so wear needs no scaling.
- **Settling.** From cold, avenues reach the yardstick in about four weeks on the congested city
  and six at one million. A city that crosses 20,000 starts from its exact flows and needs none.
- **A sudden change.** With the busiest avenue closed, the city-wide measures stay within the
  yardstick from the first week. Locally, the exact assignment moves the closed avenue's traffic
  to the two neighbouring avenues (+87,000 and +115,000 vehicles); junctions spread it over the
  surrounding avenues and streets, within their own week-to-week noise of about ±80,000 on one
  avenue line. Every district along the closed avenue keeps a main-road junction on a cross
  avenue, so borrowing a neighbour's main road changes nothing there; the spread comes from each
  district's far trips sharing one tree. Four rounds a week behave the same.
- **A new avenue.** A street line on the 1M city upgraded to an avenue mid-week carries nothing
  new until the week after next, when the week that saw it publishes 88,000 vehicles against the
  exact assignment's 80,000; it then drifts to about 54,000 over three weeks, within the method's
  avenue error.
- **Crossing 20,000.** Measured at 100,000 starting from exact flows: commute times within
  0.01%, the repair bill within 0.2%, vehicle-km by area within 0.11–0.15 (the yardstick is 0.24
  there), and car-km 4–6% higher.
- **Cost.** One million: about 0.8 s a week (0.12 s a day), the worst hour 22 ms and the week's
  start about 60 ms, against 35 s at once. The congested 3M tall city: about 0.6 s a week (0.09 s
  a day), worst hour 12 ms, week's start 45 ms, against 17 s. At 100,000: 31 ms a week, worst
  hour 1.5 ms, against 575 ms at once. Cities below 20,000 are unchanged.
- **Ten million.** On the 10M tall city, against the exact assignment's 240 s at once: about 0.7 s
  a day, the week's start about 100 ms and no other hour over about 90 ms. After settling, 48–52%
  of the busiest streets match, the repair bill is within 4%, and local-street vehicle-km within
  3%. The 500-node limit changes one busy-street flag in 30,000 there and nothing at one or three
  million, and cuts a congested week from about 10 s to 5 s.
- **Save size.** The traffic state adds about 3.5 MB of JSON at one million, beside a 28 MB save.

### Staleness

- Travel times are at most about nine days old at one million, and a cut or new road changes who
  can reach what at once below the rolling size.
- A closed road shows no traffic from the hour it closes, and a removed one is gone at once.
- Other flows are at most one week old, and after a change the averaging carries 80% of the old
  flows into the next week, so they follow it over about a month; a road built during a week
  shows its traffic when the following week publishes.

## Consequences

### Positive

- A city of one to three million spends about a tenth of a second a day on traffic, and no hour
  over about 25 ms.
- Results below 20,000 residents are exactly as before.

### Negative

- Local streets at one million carry too much traffic, though far below capacity.
- After a main road closes, its traffic spreads over avenues and streets instead of filling the
  two parallel avenues.
- Car-km jumps about 5% the week a city crosses 20,000.
- The week's start does the frozen inputs at once, about 60 ms at one million and 100 ms at ten
  million.

### Neutral

- The exact assignment stays the reference and the method below 20,000.

## Alternatives Considered

### Origins collapsed to each district's junction

Measured at one million: 2.7 s a week with district times within 0.03%, but car-km 7% high and
local streets far off. Routing each home's leg exactly to the junction fixes the local streets
around homes for little more.

### Four rounds a week

Settles in one week instead of four to six and responds no better to a closed avenue, at four
times the cost. One round passes the yardstick once settled.

### Lengths from district centres

Counting far trips at the road length between district centres overstated car-km by 7% at
100,000; the junction's own routes by 3%. Sampled homes remove most of the bias.

### Searching only junctions on far trips

Tried first on 2026-12-22 to cut the far trips' cost at ten million. Plain stretches of road
between junctions were crossed edge by edge outside the heap, which left 14,500 of 38,000 nodes
in it. Distances, chosen edges and loads matched the full search bit for bit, but a tree still
took 2.8–3.7 ms against 2.5–3.4 ms for the full search: walking each stretch and ordering the
tree for exact loads cost as much as the heap saved.

The version that shipped keeps each stretch's minutes as running sums, so a stretch is filled
from both ends in one pass, and writes only the order and the edge into each node. Far trees and
travel-time rows grow this way from any node where roads branch, a district's own node, a
junction or the inbound sink. Loads, flows and car-km match the full search exactly, at one
million and ten. A far tree at ten million costs 20–23% less. A ten-million day with 68 bus lines
then costs about what one without buses cost before (traffic 1.25 s against 1.28 s a day).

### Junction hopping on far trips

Tried on 2026-12-22: far trips routed over a coarse network of junctions, each joined to its 12
nearest, with near districts exact and the last leg from the previous junction. Car-km moved
under 1.2% at one million, but flows on single streets moved 19–28% against a week-to-week noise
of 15%, the busiest 100 streets carried 27% more, and a week cost more than the full search.
Rejected for distorting where traffic goes.

## References

- [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md),
  [ADR-052](./ADR-052-a-city-of-ten-million.md).

## Notes

The coordinator set the yardstick (the nudged exact assignment) and the conditions on
2026-12-22: one warm round if it passes after settling and after a closure, car-km from
distances, wear within the exact one's, travel times that follow roads at once, no flipping
around 20,000, and saves that resume a week exactly.
