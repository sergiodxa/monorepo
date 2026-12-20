# ADR-024: Vehicle Fleets, Electrification and Progressive Inspection

## Status

**Proposed** - 2026-12-20 (roadmap stage 6; recorded now so earlier stages leave room for it)

## Background

national-infrastructure.md §11 asks for electric vehicles as part of the energy and transport
networks: charging with real electrical capacity, occupancy and tariffs, and adoption that
responds to income, prices, financing, energy costs, charging, incentives, taxes and
regulation. It asks for fleets that transition gradually rather than electrifying with one
ordinance. It also proposes a **progressive inspection policy**: inspections more frequent as a
vehicle ages (annual under 5 years, six-monthly to 10, quarterly to 15, monthly to 20, and
illustrative fortnightly and weekly bands beyond), so that households renew fleets voluntarily
instead of facing an age ban. Every band and interval must be configurable.

The principles add that a vehicle keeps its technology until it is replaced
([ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md)).

## Context

- [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md) uses a
  configurable car-availability share until fleets exist; this record replaces it.
- Households are cohorts by age per territory, with no income distribution yet. Cause-driven
  migration (civitas-tests) introduces disposable income; adoption needs income bands.
- [ADR-023](./ADR-023-utility-networks-of-their-own.md) places electricity demand on network
  nodes, so chargers become load where they stand.
- The roadmap places this in stage 6, after transport, utilities and multiple municipalities.

## Decision

### Fleets as cohorts

```ts
interface FleetCohort {
	/** A vehicle type id: car-combustion, car-electric, van, truck, bus… with its technology. */
	type: string;
	/** Model year: what it was built with stays with it. */
	year: number;
	/** The owners' income band, or an operator account for fleets. */
	holder: string;
	/** Condition band, from ADR-018's condition scale, in a few bands. */
	condition: number;
	count: number;
}
```

- **Per territory, not per vehicle**: the save holds counts by type × year × holder ×
  condition band, a few hundred rows for a city.
- **Use** comes from ADR-020: vehicle-kilometres by mode and zone, spread over the fleet by
  type. Use wears condition; energy use and emissions per km are the type's technology.

### Renewal emerges from choices

Monthly, a share `REVIEW_SHARE_PER_MONTH` of each cohort's holders reviews its vehicle. A
multinomial logit chooses among **keep**, **buy used**, **buy new combustion**, **buy new
electric** and **give up the car**, on the annualised cost of each:

```text
cost = depreciation + financing + energy (price × use × consumption)
     + maintenance (rising with age and falling condition)
     + inspection (visits a year × (fee + time × value of time))
     + expected repairs found at inspection
     + taxes − subsidies
     + charging penalty (electric: time to charge where home charging is missing,
       public charger waits)
     − access lost (for "give up": the mode-choice log-sum difference from ADR-020)
```

Counts move with `stochasticRound` from the system's stream, so totals stay integers. Used
vehicles move between holders, so a used-car market and its prices emerge. Scrapped vehicles
leave the fleet as recycling.

### Progressive inspection

- **The policy is a table of age bands to intervals**, held by the government with
  `regulation`, with the design's schedule as the default and every row configurable. A
  collector registration with its own rules is a second table.
- **Each inspection is a cost and a time**: the fee to the inspection operator, and the owner's
  time at the value of time.
- **Findings follow condition, not age**: the probability that a visit requires a repair falls
  with the vehicle's condition band, with a cost and days off the road proportional to the
  restoration. A repaired vehicle's condition rises, as ADR-018's repair does for assets. A
  vehicle that keeps passing may stay on the road indefinitely.
- **Days off the road** remove that vehicle from car availability, and ADR-020's mode choice
  sends its trips elsewhere.
- So **renewal is voluntary**: inspection raises the cost of keeping an old vehicle, and the
  logit decides whether replacing it is cheaper for that holder. Repair work becomes jobs and
  business revenue for workshops.

### Charging

- **Chargers are capabilities** on buildings: `homeChargers` per dwelling (from a policy of
  EV-readiness in new buildings), and `publicChargers` with power (kW) and ports at car parks,
  workplaces, service areas and depots. Each draws its load on the electricity network at its
  node.
- **Charging demand** is electric vehicle-kilometres × consumption, split between home, work and
  public by what is available. Public waits come from utilisation over ports, by a documented
  queueing approximation (`CHARGER_QUEUE_*`), and enter the charging penalty.
- **Tariffs** per kWh are set by the operator and paid owner → operator as `charging`, and the
  operator pays the grid like any consumer.

### Policies

All are commands with documented effects on costs only: EV purchase subsidies and taxes,
EV-readiness of new buildings, low-emission zones (a charge per combustion trip into a zone,
through ADR-020's generalised cost), and a phase-out of new combustion registrations from a
year. No policy changes the existing fleet directly.

### Effects with modelled channels

- **Emissions** per km by technology into civitas-geo's pollution layers when they exist;
  electricity's emissions are the generators'.
- **Road wear** by vehicle weight (ADR-018), so heavier electric cars wear roads too.
- **Congestion** is unchanged by drivetrain: an electric car is still a car in assignment.

### State, owner, order and migration

- **`fleet`**, a new monthly system after `economy`, owns fleet cohorts and inspection
  accruals. It reads ADR-020's vehicle-kilometres, prices and policies.
- **Migration**: the scenario's starting fleet, or one derived from the car-availability share
  and households at an assumed age profile (scenario data), all combustion where the era has no
  electric cars.

### Diagnostics and renderer

- **Why holders keep old cars or switch**: the cost components of each choice for a holder band.
- **Charging**: public utilisation, waits, unmet charging, and grid load from chargers.
- **History**: fleet by type and age, average age, electric share, inspections and failure
  rates, emissions.
- **Renderer**: a fleet panel (age pyramid by type), charger markers sized by use, and an
  emissions overlay. Vehicles are not drawn one by one.

## Consequences

### Positive

- **Fleet transition is gradual and explained**, by holder band and by cost.
- **The inspection policy is testable against alternatives** (an age ban, no inspection,
  subsidies) under the same model, as policy neutrality asks.

### Negative

- **Needs income bands**, which the engine lacks; this waits on the migration and economy work
  that introduces them.
- **Many coefficients** in the choice model, inspection findings and charging queues.

### Neutral

- Until this lands, ADR-020's car-availability share stands in for fleets.

## Implementation Plan

Stage 6. Each step is one `feat(civitas)` commit, spec first; none starts before ADR-020 and
ADR-023 have shipped and households have income bands.

1. **Choice and inspection maths** (`fleet.ts`, pure): annualised costs, logit, inspection
   findings by condition band, queue approximation.
2. **Fleet state and migration**; car availability from the fleet.
3. **The fleet system** and money flows (purchases, inspections, repairs, charging), with a
   money conservation test.
4. **Chargers** as capabilities and load on ADR-023's network.
5. **Policies** as commands; an experiment comparing the progressive schedule with an age ban.
6. **Renderer** panels and overlays (civitas-ui).

## Alternatives Considered

### Individual vehicles

- **For**: exact histories.
- **Against**: cost grows with vehicles; cohorts carry the same distribution at a fixed cost.

### Adoption as an S-curve over time

- **For**: easy to calibrate to real adoption.
- **Against**: a timed curve is an unexplained driver; prices, charging and policy would not
  move it.

**Recommendation**: fleet cohorts with a monthly choice model, as decided above.

## References

- `apps/civitas/docs/design/national-infrastructure.md` §5, §10, §11.
- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md),
  [ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md),
  [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md),
  [ADR-023](./ADR-023-utility-networks-of-their-own.md).

## Notes

Recorded early so earlier stages keep its inputs available: vehicle-kilometres by mode and
zone, and electricity load at nodes. No question for the user before stage 6.
