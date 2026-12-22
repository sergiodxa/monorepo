# ADR-018: Condition, Maintenance and Scheduled Failures

## Status

**Accepted** - 2026-12-20

## Background

The simulation principles ask for infrastructure that degrades, needs maintenance, fails and
suffers disruptions that propagate between dependent systems, with redundancy, reserves,
alternative routes, emergency resources and preventive maintenance, and with resilience that
emerges from the networks' real structure. Today a building and a road last forever at full
capacity, upkeep is a flat monthly payment that buys nothing, and nothing ever fails.

## Context

What the engine already has to build on:

- **Dependencies through service**: a building's efficiency is the lower of its electricity and
  water service, and a water pump's output scales with its own electricity service, so a power
  shortfall already cuts pumping.
- **Roads carry everything**: utilities follow road components, and a building is connected
  only on the component the regional highway enters through. Losing a road tile can split a
  component.
- **A scheduled event queue** ordered by `(at, seq)`, saved with the world, and run before the
  systems at each tick.
- **Per-system random streams**, saved, so a seed replays the same draws.
- **Diagnostics and history** are being built by the civitas-tests session: structured causes
  the page reads, and metric time series.

The constraints are the usual ones: every coefficient is named, documented and configurable;
money moves only through `world.transfer`; no system writes another's state; and nothing scans
every tile or asset each tick.

## Decision

### Condition

Every **asset** has a condition between 0 (failed) and 1 (new), stored as an integer in
thousandths so it stays exact:

- **Buildings** gain `condition: { value, at, rate }`: the value at minute `at` and the daily
  rate it falls at since. The current condition is computed on read, as the value less the
  rate times the days since, so nothing updates it each tick; whoever changes the rate
  (maintenance, load) first writes the current value and the time.
- **Road segments** of [ADR-019](./ADR-019-roads-as-a-segment-graph.md) carry the same `condition: { value, at, rate }`. Segments are
  cut at junctions, design changes and chunk borders, so a segment is at most one chunk's run
  and its condition stands for a stretch of road a crew repairs as one job.

**The rate** comes from documented, configurable data:

```text
rate = 1 / (designLifeYears × 360)
     × (1 + loadSensitivity × max(0, utilisation − 1) + useSensitivity × utilisation)
     × (1 − preventiveEffect × maintenanceCoverage)
```

- `designLifeYears`, `loadSensitivity` and `useSensitivity` are fields of each building type
  (and of each road design for segments); a technology from
  [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md) may change them.
- **Utilisation** is a building's output over its capacity (a generator at full dispatch is 1,
  overloaded above 1), and for a road segment its assigned peak-hour volume over its capacity
  from the weekly traffic assignment of [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md), so road wear follows real use.
- `preventiveEffect` (default 0.6) is how much full preventive maintenance slows wear;
  `maintenanceCoverage` is the share of the asset's required maintenance its owner paid last
  month.

**Condition reduces capacity** through one curve per type, data as well:

```text
capacityFactor = 1                                   when condition ≥ wornThreshold
               = minCapacity + (1 − minCapacity)
                 × condition / wornThreshold          otherwise
```

A worn generator produces less, a worn pump pumps less, a worn clinic serves fewer people. A
road segment below its `closeThreshold` closes, as if it were out of service; above it, the
capacity factor lowers both its capacity and its free-flow speed, as ADR-019 describes. The factor composes
with ADR-016's effective capabilities through one helper every system reads:

```text
availableCapacity = capabilitiesOf(building) × capacityFactor × (out of service ? 0 : 1)
```

### Maintenance

Maintenance is spending, and every payment is a transfer:

- **Required maintenance** per asset is data: a type's `maintenanceShare` of its construction
  cost a year, and a segment's share of its design's construction cost per metre. Today's flat `monthlyUpkeep` splits
  into operating cost (staff, consumables), which the economy keeps paying, and required
  maintenance, which moves here.
- **Each owner sets a preventive budget** as a share of its assets' required maintenance
  (default 1). Monthly, the maintenance system pays `maintenance`, owner → external, up to the
  budget and the owner's balance, and spreads it over the owner's assets, worst condition first.
- **Deferred maintenance becomes a backlog**: required minus paid accumulates per owner, shown
  in money. Coverage below 1 speeds wear, so a backlog shows up later as worn assets and more
  failures, never as a direct penalty.
- **Repair** (`repair`, the owner or a government with the power its category needs) restores
  an asset to the `repairTo` condition (default 0.8) at a cost proportional to the condition
  restored times its replacement cost, over `repairDays`, during which the asset is out of
  service. **Rehabilitation** (`rehabilitate`) restores it to 1 at a higher share and duration.
  Both are paid as `repair`, owner → external.
- **Automated policies**: an owner may set a repair threshold; when an asset's condition will
  cross it, a scheduled event queues its repair. A government's default policy repairs failed
  assets immediately.

### Road wear and repaving

Roads wear by the budget their owner funds (calibrated 2026-12-22 against the developed Buenos
Aires):

- **Pace.** A quiet street that is fully maintained wears from new to its first potholes
  (condition 700) in 15 years. Traffic multiplies that by `1 + 1.5 × utilisation`, plus the
  overload term above capacity. Underfunding multiplies it by `1 + 9 × unfunded share`: ×3.25 at
  75%, ×5.5 at 50%, ×7.75 at 25%.
- **Repaving.** With the budget fully funded, a segment that reaches potholes is resurfaced to
  new at 40% of the replacement cost of the condition restored. A partial budget patches, at 15%,
  only the funded share of each month's wear, so potholes stay. A broken segment (below 350) is
  rebuilt as new road at the full replacement cost, paid in proportion to the funding.
- **Result.** Measured over 15 years on four seeds, with the budget held at each level:
  potholes appear at 4.2 years at 75%, 2.5 years at 50% and 1.8 years at 25%, and segments
  break from 8.25 years at 50% and 4.7 years at 25%. Full funding keeps streets clean until it
  resurfaces them at about 12.75 years. Counting the player's maintenance, repaving works and
  households' car repairs, in thousands at years 5 / 10 / 15:

  | Funded | Maintenance + works + car repairs | Of which car repairs by year 15 |
  | -----: | --------------------------------- | ------------------------------: |
  |   100% | 22.6 / 45.3 / 77.1                |                               0 |
  |    75% | 17.8 / 39.5 / 65.2                |                         5.8–7.3 |
  |    50% | 14.8 / 50.6 / 91.3                |                       15.6–20.7 |
  |    25% | 20.8 / 74.0 / 128.3               |                       26.1–32.2 |

  Below 75% a cut saves money only for the first few years: 50% and 25% cost more than full
  funding by year 10. 75% stays cheaper at the price of potholes and car repairs, a trade-off
  left to the player. Seeds differ by about 20% in cost and not at all in timing. An opposition
  may pass a law restoring full maintenance once potholes spread, which ends a cut early.

### Failures

- **Hazard rises as condition falls**, in failures a year, with both coefficients per type (and
  for roads):

  ```text
  hazard = baseFailureRate × exp(conditionSensitivity × (1 − condition))
  ```

- **Failures are scheduled events**, never per-tick rolls. When an asset's hazard changes (it
  is built, repaired, or its condition crosses one of a few bands), its next failure time is
  drawn from the exponential distribution at that hazard and queued as `failure-check`. On the
  check, if the asset's band is unchanged the failure happens; otherwise a new time is drawn.
  Exponential draws are memoryless, so re-drawing on a change is exact.
- **Draws are counter-based**: each draw hashes the world seed, the asset id and the asset's
  draw counter, so the time one asset fails never depends on how many other assets drew first.
  Road segments draw like buildings, one failure check per segment; since segments stop at
  chunk borders, the number of queued checks grows with segments, never with tiles.
- **An outage** puts the asset out of service, records `outage: { since, cause }` on it, and
  emits a diagnostics cause. Overload (utilisation above 1 for a run of days) is a second
  cause, beside wear.
- **Repair capacity is finite**: each owner has repair crews, from depot buildings with a
  `repairCrews` capability, plus contracted crews from the market at a higher price and a
  longer response. A failed asset waits in its owner's queue, ordered by `(failed at, seq)`,
  until a crew is free; `repair-complete` brings it back.

### Propagation

Effects travel only along modelled dependencies, so resilience comes from the networks'
structure:

- **Inputs generalise.** A building type lists the inputs it needs (`electricity`, `water`,
  `road`), and its efficiency is the lower of their service, as today. A pump that loses power
  loses output, and the clinics it supplies lose water in turn, through the same rule.
- **Backup power**: a type may carry `backupElectricity` (kW) and `backupHours`. During an
  electricity shortfall it keeps serving from backup for those hours a month, buying fuel as
  `backup-fuel`, owner → external. Clinics and hospitals carry it in the default catalog;
  other types may add it.
- **Road closures split networks.** The road graph holds only segments in service, so a closed
  segment can split a component: buildings beyond it lose their connection to
  the regional highway, and with it their power, water and commuters. When another path
  exists, the component stays joined and nothing is lost: the alternative route comes from the
  graph itself.
- **Commuters reroute.** The traffic assignment routes around a closed segment at its next run,
  so a closure lengthens commutes and raises commuting costs, which ADR-015's rents and migration
  read. Goods supply follows the same routes once freight exists.

### Redundancy and reserves

- **Backup generators and storage are catalog data**: backup as capabilities on a type,
  storage as the types ADR-016 introduces, active once electricity dispatches by time of day.
- **Reserve margin**: the electricity operator holds a configurable reserve margin over demand
  (default 15%). Development's headroom counts capacity minus the reserve, so the reserve is
  there when a plant fails.
- **Emergency imports**: each external connection gains an emergency tranche, with a capacity,
  a price above the normal import price and a monthly hour limit, billed as
  `emergency-imports`. It covers a shortfall when the normal import is full.

### Ownership and order

| State                                                | Owner                                             |
| ---------------------------------------------------- | ------------------------------------------------- |
| condition, outages, backlog, repair queues, crews    | `reliability` (new system and its event handlers) |
| maintenance payments                                 | `reliability`, monthly                            |
| service, dispatch, reserve, backup and emergency use | `utilities`                                       |
| the road graph                                       | derived from the segments that are in service     |

- `reliability` writes only its own state. `utilities` reads available capacity through the
  shared helper; `development` and `census` read the same helper. Nothing else writes
  condition or outages, and `reliability` never writes service.
- **Within a tick**, due events run first (failures and repair completions, in `(at, seq)`
  order), then systems in the fixed order. A failure at minute `t` is seen by the next hourly
  utilities run: a service gap lasts at most one hour after the failure, which is documented.
- **Monthly**, `reliability` runs after `economy`, so maintenance spends what is left after
  wages and bills, then recomputes rates and re-schedules failure checks whose band changed.
- Utilisation reaches `reliability` as last month's figure from `utilities`, so wear never
  depends on a value written later in the same tick.

### Per-game settings

Chosen at setup and saved with the game; the scenario supplies the defaults.

| Setting                 | Options                                                                                                                             | Default                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Infrastructure failures | off, rare (hazard × 0.25), normal (× 1), frequent (× 3)                                                                             | normal                          |
| Wear                    | on, slow (half the pace), off (assets stay new), original (saves before version 42: patches restore 200 and broken roads resurface) | on; Relaxed slow; Sandbox off   |
| Repair crews            | contracted crews plus optional depots, unlimited instant repair                                                                     | contracted plus optional depots |

Contracted crews are always available, so building a depot is a choice that makes repairs
cheaper and faster, never a requirement. Every owner starts with full preventive funding, and
critical types carry their backup power built in.

A new game offers the presets "Realistic", "Relaxed" and "Sandbox", each a full set of these
settings, with an advanced panel to change any one of them (the user's answer, 2026-12-20).

### What the player sees

The user chose how breakdowns reach the player:

- **Map markers** always show every current outage, closed road and asset under repair.
- **A monthly reliability report** always summarises condition, maintenance paid and backlog,
  failures, outage-hours and the hours residents spent without power or water.
- **A notification** appears only when a failure cuts power or water to people, one per cause:
  a failed pump that leaves three districts without water is one notification, which lists
  what it affects and offers to repair.

### Migration of saves

One save version, after ADR-015's and ADR-016's:

- every building's condition starts at 1 with today's rate, and so does every road segment
  ADR-019's migration creates;
- owners get a preventive budget of 1, no backlog and no crews (contracted repair only);
- every asset's first failure check is drawn and queued in id order, buildings then segments,
  so the migration is deterministic;
- `monthlyUpkeep` splits by each type's new `maintenanceShare`, so owners pay the same total as
  before while coverage is full.

A migrated world will now see failures it would not have seen, so it does not continue
identically: that is the feature, and the migration test asserts determinism and conservation
rather than an unchanged snapshot.

### Performance

- **No per-tick work**: condition is evaluated on read; failures and threshold crossings are
  queued events.
- **Monthly work is per asset**: one pass over buildings and road segments to pay maintenance
  and update rates.
- **Road events per segment**, and segments are bounded per chunk, so a map's event count grows
  with its segments, not its road tiles.
- **A closure updates the graph locally**: ADR-019's components recompute only the component
  that lost or regained a segment. If outages become frequent on large maps, the queue's linear insert becomes a
  binary heap; the saved shape stays an ordered list.

## Consequences

### Positive

- **Maintenance matters**: a city that defers it gets older, weaker and less reliable assets,
  through a mechanism the player can read.
- **Resilience is structural**: redundant roads, reserve margins and backup power protect what
  they physically protect, and nothing else.
- **Reasons for every outage**, from the failed asset down to each building that lost service.

### Negative

- **More state and tuning**: lives, sensitivities, hazards, thresholds and crews all need
  calibration with headless experiments.
- **Randomness the player feels**: failures are seeded and reproducible, but a run can be
  unlucky.
- **Road wear depends on traffic assignment** (ADR-020); until it lands, roads wear by age
  alone.

### Neutral

- **Upkeep changes meaning**: part of it becomes maintenance, which can now be cut.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first: its tests land red, then the code.

1. **Condition and hazard maths.** New `reliability.ts` helpers (condition on read, rate,
   capacity curve, hazard, counter-based exponential draw) and `reliability.test.ts`, pure.
   _No collision; can start now._
2. **Durability data.** `catalog.ts` gains design life, sensitivities, maintenance share,
   failure rates, thresholds and `backupElectricity` / `backupHours` on clinics; road values on
   each road design. A catalog test checks every type carries them. _Small collision with any
   catalog edit; after the site rules._
3. **Available capacity helper.** `indicators.ts` exposes `availableCapacity(world, building)`;
   `systems/utilities.ts`, `systems/census.ts`, `systems/development.ts` read it. No behaviour
   change while condition is 1. _Same cross-cutting change as ADR-016's `capabilitiesOf`: land
   them as one step after integer money, cause-driven migration and diagnostics._
4. **Condition in state and its migration.** `types.ts` (`Building.condition`, `outage`,
   `RoadSegment.condition`, owner budgets, backlog, crews, new event types), `world.ts`
   (`migrateState`), `changes.ts`; `world.test.ts` for determinism, restore and the migration.
   _After ADR-016's state step, so save versions land in order; collides with history if it
   adds state._
5. **Maintenance system.** New `systems/reliability.ts` monthly after `economy`; `economy.ts`
   pays operating cost only; tests for coverage, backlog, wear speed and a long-run money
   conservation test. _Collides with integer money in `economy.ts`; after it._
6. **Failures and repair queues.** Failure checks and repair completions in `engine.ts`'s
   `handleEvent`, delegating to `systems/reliability.ts`; `repair` and `rehabilitate` in
   `commands.ts`; a depot type with `repairCrews`; tests for seeded reproducibility, queueing
   and that a draw for one asset is independent of the others.
7. **Road closures.** A closed segment leaves ADR-019's road graph; tests that a closed segment
   splits a component, a parallel road keeps it joined, and closure and reopening restore the
   same component ids. _After ADR-019's segment graph step._
8. **Backup, reserve and emergency imports.** `systems/utilities.ts` and `WorldConfig`
   connections; tests for a clinic serving through an outage for its backup hours, the reserve
   held from development, and the emergency tranche's price and limit.
9. **Road wear from use.** Segment utilisation from ADR-020's volume over capacity. _After
   ADR-020's assignment step._
10. **Documentation and renderer**: rules, world model and decisions for civitas-docs; a
    condition overlay, outage markers and the repair tools for civitas-ui.

### What it needs from diagnostics and history

- **Causes with parents**: an outage is one cause, and each building that lost service because
  of it is a child cause naming it, so the page can walk from "no water here" to "pump failed,
  because the road segment its power line runs along closed".
- **Causes that end**: an outage has a start and an end, so the page shows current outages and
  history counts their duration.
- **Monthly series**: average condition by asset kind and owner, maintenance paid and backlog,
  failures and outage-hours, and customer-hours without power and water (the city's SAIDI).

## Alternatives Considered

### A failure roll for every asset every tick

Each tick, every asset rolls against its hazard.

- **For**: simplest to write and to reason about.
- **Against**: a scan of every building and road tile each tick, the cost this engine is
  removing elsewhere, and one shared stream makes every asset's fate depend on every other's.

### Random outages at fixed rates, no condition

Assets fail at a type's flat rate and are repaired after a fixed time.

- **For**: small; gives the player disruptions to plan for.
- **Against**: maintenance has nothing to act on, which leaves out preventive maintenance and
  ageing, both of which the principles ask for.

### Network-level reliability only

Each network has an availability figure (for example 99.9%) that scales its supply.

- **For**: cheap, and enough for aggregate neighbours.
- **Against**: no location, so no road closure splitting a district and no alternative routes;
  resilience stops emerging from structure. It remains the model for ADR-012's aggregate
  cities.

**Recommendation**: per-asset condition evaluated on read, with failures scheduled as events
from counter-based draws, as decided above.

## References

- `apps/civitas/docs/design/simulation-principles.md`, "Reliability and System Resilience" and
  "System Boundaries and Dependencies".
- `apps/civitas/docs/design/national-infrastructure.md` §10: reserve, outages and maintenance.
- [ADR-003](./ADR-003-seeded-random-stream-per-system.md): seeded streams.
- [ADR-004](./ADR-004-fixed-system-order-and-calendar.md): system order and intervals.
- [ADR-005](./ADR-005-utilities-along-road-components.md): utilities follow road components.
- [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md) and
  [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md).

## Notes

Decided on 2026-12-20, under the user's rule that internal design is settled by
recommendation and gameplay rules in doubt become per-game settings:

- **What wear does**: it lowers capacity gradually and raises the chance of failure; wear can
  be switched off per game.
- **Repair capacity**: contracted crews always, depots optional; unlimited instant repair is a
  per-game setting.
- **Maintenance by default**: every owner starts fully funded, and the player lowers budgets.
- **Backup power**: built into critical types such as clinics.
- **Road condition**: per road segment, now that [ADR-019](./ADR-019-roads-as-a-segment-graph.md) makes roads a segment graph,
  with wear from [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md)'s volume over capacity.
