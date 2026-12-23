# ADR-063: Residents Judge Their Commute

## Status

**Accepted** - 2026-12-22

## Context

Buses move approval only through street wear ([ADR-062](./ADR-062-city-bus-lines.md)), so a
player who relieves jams with buses wins nothing residents notice. The travel model now measures
each district's commute door to door, and the minutes jams add to it. The user wants commutes
to count in approval: jams should hurt, and buses that cut them should pay back.

## Decision

- **Outcome.** Each district's door-to-door minutes one way, averaged over its commuters, with
  the minutes jams add counted twice, since people resent time stuck in traffic most. Residents
  remember it over about three months, as they remember waste.
- **Expectation.** Absolute, by the city's size: 8 minutes in a town of up to 10,000, 10 at
  100,000, 25 at ten million, growing with the log of residents in between. The expectation
  does not track the city's own empty-road commute, so a sprawling city cannot meet it by
  distance alone.
- **Satisfaction.** One half while the expectation is met, falling with the share by which the
  commute runs over it, on the same severity curve as the streets. Districts are averaged by
  residents.
- **Weight.** Half the streets' share of approval, so it grows with the city as the streets'
  does. The government holding transportation answers for it.
- **Why.** Every unhappy district names its cause. It is `distance` when its minutes on empty
  roads already exceed the expectation, and `jams` otherwise. The messages
  `commute.far` and `commute.jammed` carry the worst district's minutes. A third cause, no bus
  within reach, joins once residents without a car ride buses.
- **Setting.** `commuteOpinion: "judged" | "ignored"`. Old saves migrate to `ignored`. New games
  also start `ignored` until the approval it gives is checked against cities with jams, without
  them and with buses, now that residents without a car ride buses; a bus that took only drivers
  made the average look worse and would have punished the player for building one.

## Consequences

- Jams cost approval in a large city, and buses that cut them win it back.
- A small town meets its expectation easily; the commute weighs on approval only as the city
  grows.
- The commute is read at month close, once a week's travel measurement is in.

## Alternatives Considered

- **An expectation relative to each city's empty-road commute.** This would have needed a second
  measurement of travel times on every rotation, roughly doubling travel's hourly work. It would
  also have let a city that sprawls far meet expectations by distance alone.
- **25 rising to 45 minutes.** The measured commutes run from 3 to 17 minutes up to ten million
  residents, so nobody would ever have been unhappy.

## References

- [ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md)
- [ADR-062](./ADR-062-city-bus-lines.md)
