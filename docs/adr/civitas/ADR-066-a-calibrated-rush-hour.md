# ADR-066: A Calibrated Rush Hour

## Status

**Accepted** - 2026-12-23

## Context

Streets almost never filled. The played 90k city showed 0.01 min of jams per commute, a 1M city
0.03. At 10M the figures disagreed: the assigned flows ran most peak driving over capacity,
while the commute figure followed each trip's best detour and showed a quarter of a minute.

What was measured:

- **Trip length comes from the map, not the model.** Distribution fills every job, so the
  deterrence barely moves it: from 0.08 to 0.015 a minute, the mean car commute changes by
  under 10% (90k: 1.6 km either way; 10M: 6.4 to 7.1 km). Jobs near homes keep trips short, and
  that is the reward for good planning the game wants, so the deterrence stays.
- **The peak held commutes alone:** 0.06 to 0.09 car trips per resident in the busiest hour. A
  real morning peak also carries errands, school runs and vans.
- **The BPR curve climbs to the fourth power past capacity**, which turns a link at ten times
  its capacity into thousands of free times. This is part of why the 10M figures disagreed.
- **Road supply is not the cause:** 3.4 lane-km per 1,000 residents at 90k, 0.7 at 10M.

## Decision

A setting, `traffic: "calibrated" | "light"`. New games play "calibrated"; saves from before
migrate to "light" and keep the commute-only peak on the BPR curve.

Under "calibrated":

- **A fuller peak:** the hour's commuter cars are multiplied by 1.3 for errands, school runs and
  business trips, then vans and trucks make 12% of the result (×1.48 in all). The month's
  commuting car-km divides that back out, so fuel counts commutes alone, as before.
- **Queues past capacity:** below capacity the BPR curve holds; past it, a road's time grows by
  2 free times per unit of excess (3.15 free times at twice its capacity). Assignment, road
  times, bus times and the traffic view all use this curve.
- **More drivers on longer trips:** the share of commuters who drive is
  `1 − 0.4 × exp(−km / 4)`: 60% for a trip within a district, about 90% past 10 km, as
  walking and cycling fade.
- **One delay:** the city's delay ratio is the peak's car-minutes driven over their free-flow
  minutes, across every segment and direction of the assigned flows. Each home district's jam
  minutes are its share of that delay, half by its drivers' free minutes and half by the jams
  on its best routes. The commute figure, residents' opinion and the traffic view therefore add
  up to what the roads carry.
- **The worst stretch is named:** each morning the traffic system reports the stretch whose
  queue costs the peak the most car-minutes, once it carries more than its capacity. The streets
  advisor names its street, cars an hour, capacity and minutes lost, and lists the answers
  available today: widen it, a parallel road, a bus line, jobs zoned nearer homes. A town whose
  roads stay under capacity hears nothing.
- **One averaging round a week** stays for cities routed by junction. A second round cost 2.5×
  as much at 10M (1,975 ms against 836 ms of routing per simulated day) and is not needed once
  past-capacity delay grows in a straight line.

## Consequences

Measured over three weeks of settled traffic, residents' average commute door to door:

| City                       | Light    | Calibrated | Jams (calibrated) |
| -------------------------- | -------- | ---------- | ----------------- |
| played 90k (good layout)   | 9.5 min  | 8.4 min    | 0.03 min          |
| 1M balanced                | 14.1 min | 11.8 min   | 0.95 min          |
| 10M, 0.7 lane-km per 1,000 | 27.5 min | 35 min     | 19 min            |

The 90k and 1M averages fall because more short trips drive instead of walking. Routing at 10M
costs 836 ms per simulated day, against 797 ms on the light model.

Residents' commute expectation is refitted to these figures by the institutions work, keyed to
the same setting; a "light" game never judges commutes.

Bus ridership, the default fare, parking meters and tolls were set on the light model's
figures, and are rechecked next.
