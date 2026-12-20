# ADR-004: Systems in a Fixed Order with Intervals, on a 360-Day Calendar

## Status

**Implemented** - 2026-12-20

## Background

The simulation's rules run at different rates: utilities every hour, the census and
development daily, migration weekly, demographics and the economy monthly. Each reads what
earlier rules produced, and the result must be deterministic.

## Context

Running every rule every tick wastes work on slow rules. Free-running timers per rule make the
order of updates depend on scheduling. Real calendars have months of 28 to 31 days, so a
monthly rule would land on different multiples of the daily one.

## Decision

A system is `{ name, interval, run(world) }`. `SYSTEMS` in `engine.ts` lists them in one fixed
order: utilities, census, development, migration, demographics, economy. Each tick advances the
clock, runs due scheduled events, then runs every system whose interval divides the new minute,
in that order. Time is whole minutes since the founding, on a calendar of 60-minute hours,
24-hour days, 7-day weeks, 30-day months and 12-month (360-day) years.

## Consequences

### Positive

- **Deterministic dependencies**: a system reads the latest output of every system before it.
- **Cheap slow rules**: the economy runs once a month, not every hour.
- **Exact alignment**: every month is a multiple of the day, so monthly and daily runs coincide.

### Negative

- **Limited expressiveness**: a slower system cannot react within its interval, and two systems
  that need each other's output in one tick cannot both have it.
- **Calendar drift**: weeks do not divide months, and dates differ from real ones.

### Neutral

- **Tick length**: a `minutesPerTick` out of step with an interval makes that system run less
  often; the utility meter bills the whole stretch between runs.

## Alternatives Considered

- **Event-driven scheduling of every rule**: flexible, but harder to reason about and replay.
- **A real Gregorian calendar**: familiar dates, irregular monthly alignment.
