# ADR-025: System Ownership and Tick Phases

## Status

**Implemented** - 2026-12-20

## Background

[ADR-004](./ADR-004-fixed-system-order-and-calendar.md) runs six systems in one fixed order,
each when the clock is a multiple of its interval:

- utilities, hourly;
- migration, weekly;
- demographics, monthly;
- census, daily;
- development, daily;
- economy, monthly.

Every system receives the whole `World` and may write any of it. The simulation principles ask
for more:

- each system owns its authoritative state;
- interactions go through phases, queries, commands, resource requests and events;
- there are no circular dependencies;
- there is a deterministic strategy for systems at different frequencies.

## Context

### Who writes what today

| State                                    | Written by                                                                            | Problem                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `building.network`, `building.connected` | utilities                                                                             | Derived road access, saved and kept by the utility system   |
| `building.service`                       | utilities                                                                             | On the shared `Building`, beside fields other systems own   |
| `building.residents`, `building.workers` | census                                                                                | Same record; read by economy and migration                  |
| `building.status`                        | `startConstruction`, the engine's `construction-complete` handler                     | Lifecycle split between a command helper and the engine     |
| `population[*].cohorts`                  | migration, demographics, the `demolish` command                                       | Three writers of one figure                                 |
| `meter`                                  | utilities adds to it; economy bills and **resets** it                                 | One system clears another's state                           |
| new buildings                            | development calls `checkSite` and `startConstruction` from commands                   | Developers bypass the `Command` path every other actor uses |
| `stats.*`                                | utilities (electricity, water), census (people, jobs, services), development (demand) | One record with three writers; each owns its own keys       |
| accounts and ledger                      | everyone, through `world.transfer`                                                    | Already a single write path, which books both sides         |

### The import graph

No system imports another system. `systems/development.ts` imports `commands.ts`, the only
place where a system reaches into command internals. `world.ts` imports `elevation.ts` at run
time, and `elevation.ts` imports `World` as a type only, so the graph has no run-time cycle
today. Nothing fails if one appears.

### Frequencies

A system runs when `time % interval === 0`, so a slower system reads whatever a faster one left
last. Two flows cross frequencies:

- **Utility consumption** accumulates hourly in the meter for the monthly bill. When the tick
  length is not a divisor of an hour, utilities uses `minutesBetweenRuns` (an lcm) to bill
  complete stretches.
- **Weeks and months are misaligned**: 7 days does not divide 30, so migration's week straddles
  the economy's month. This is harmless today because nothing migration writes is billed by
  period.

## Decision

### 1. Every piece of state has one owner

An owner is one system or one domain module. It holds the only code that writes its state, and
every other part of the engine reads it through queries.

| Owner                          | Owns                                                                                                                 |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `network` (part of utilities)  | road access per building (derived, rebuilt on restore)                                                               |
| `utilities`                    | the service share per building and utility, consumption by closed billing period, `stats.electricity`, `stats.water` |
| `population` (a domain module) | cohorts and population flows: births, deaths, arrivals, departures, evictions are requests to it                     |
| `census`                       | occupancy (residents and workers per building), the people and jobs figures in `stats`                               |
| `development`                  | `stats.demand` and its own decisions, which reach the world as construction commands                                 |
| `construction` (commands)      | building records and their lifecycle (`construction` → `operating`), whoever the actor                               |
| `economy`                      | the ledger's monthly roll; money still moves only through `world.transfer`                                           |

The table lives in `docs/simulation-rules.md`, and each `System` declares `owns: StateKey[]`.

### 2. Building records split by owner

`Building` keeps what construction owns: type, footprint, owner, status and dates.

- The service shares move to `utilities.service[buildingId]`.
- Occupancy moves to `census.occupancy[buildingId] = { residents, workers }`.
- Road access becomes derived and leaves the save.

The renderer's `building` change keeps its current shape. `touchBuilding` composes it from the
three owners, so the page changes nothing.

One save version moves the values unchanged, so a restored world continues identically.

### 3. A tick runs in phases

A system becomes `{ name, interval, owns, phases }`, where `phases` holds optional handlers for
these steps:

1. **events**: scheduled events due now (the engine, as today);
2. **declare**: systems post requests to owners, such as population changes or construction
   commands;
3. **allocate**: owners resolve requests and allocate supply to demand. Utilities allocates
   service, population applies changes, and census allocates homes and jobs;
4. **settle**: money moves. The economy bills closed periods, pays wages and collects taxes;
5. **respond**: systems react to what they were allocated, such as developers choosing what to
   build next and later stalls, failures and diagnostics;
6. **publish**: the engine emits `time`, `stats` and diagnostics changes.

The engine runs phase by phase. Within a phase, due systems run in `SYSTEMS` order. A handler
receives a `SystemContext`:

- `read`: a deep-readonly view of the whole state;
- `own`: writable access to its owned slices only;
- `request(owner, request)`: posts a typed request to another owner;
- `emit(diagnostic)`: reports a diagnostic.

The types enforce ownership at `bun typecheck`, with no run-time cost.

### 4. The multi-frequency strategy

- **Due on multiples.** A system's phases run on the ticks whose minute is a multiple of its
  interval, as today.
- **Requests resolve the tick they are posted.** An owner resolves requests addressed to it in
  that tick's allocate phase, whether or not its own periodic work is due. Requests resolve in
  the order they were posted: by phase, then system order, then posting order.
- **Commands are allocate-phase requests.** A command issued between ticks applies at once
  through the same resolvers, so the `demolish` eviction becomes a request to `population`.
- **Slower systems read the latest allocation.** A monthly system reads the values the faster
  owners allocated in this tick or earlier, never values from a later tick.
- **Producers close periods.** A flow measured for a slower consumer is accumulated by its
  producer into periods keyed by the consumer's calendar (the billing month). The consumer reads
  a closed period and never clears another owner's state.
- **The tick divides an hour.** `minutesPerTick` must be a divisor of 60, refused at founding
  with a reason, so every hourly system runs every hour and `minutesBetweenRuns` goes away.

### 5. Dependency rules, enforced by tests

- No run-time import cycle under `app/services/simulation/`. Type-only imports are allowed.
- No module in `systems/` imports another system or `commands.ts`. Systems reach construction
  through requests, and shared rules live in domain modules such as `indicators.ts`,
  `demography.ts` and `population.ts`.
- `boundaries.test.ts` builds the run-time import graph from the source:
  - it fails on any cycle, printing it;
  - it fails on a system-to-system import;
  - it fails on a `systems/` import of `commands.ts`, with an allowlist that starts with
    `development` and is emptied by step 5 of the plan.

### 6. Ownership is also checked at run time, in tests

A test harness wraps each system's `run`, as `sdxc run bench` does, and compares the state
before and after each call. Every changed path must fall under the system's `owns`, or under an
explicit allowlist of today's cross-writes. The allowlist only shrinks, and its last entry goes
with the last refactor step.

## Consequences

### Positive

- **Every write has one place to look**, which diagnostics and explanations need ("why is this
  home unpowered?" is answered by the utility owner alone).
- **Frequencies have rules**: a new system knows when its inputs are fresh and how to read a
  slower flow.
- **Cycles and cross-writes fail a test** instead of a review.
- **Saves lose derived state** (road access), closing one gap row.

### Negative

- **A cross-cutting refactor** of every system, colliding with the queued engine work (see the
  plan).
- **Phase-major execution** costs one more loop per tick. The bench shows systems take well
  under 1 ms a day except development, so this is negligible.
- **More indirection**: a request object replaces a direct assignment.

### Neutral

- **Order still decides** within a phase. Phases make the order coarse and explainable; they do
  not remove it.

## Implementation Plan

Each step is one `feat(civitas)` or `refactor(civitas)` commit, test first, every test green.
A step that keeps results unchanged proves it with
`sdxc run simulate --years 20 --json` and the `income-tax` experiment's JSON, identical before
and after, noted in the commit body. A step that changes results says so in its title.

1. **Boundary tests** (`boundaries.test.ts`, `ownership.test.ts` with today's allowlist). New
   test files only, results unchanged. _Can start now._
2. **`owns` on `System`** and the ownership table in `docs/simulation-rules.md`; the ownership
   test reads `owns`. Results unchanged. _Small, after civitas-docs' current pass._
3. **Phase-major engine, one phase per system**: each `run` becomes the single handler of the
   phase its position implies, so the order is today's exactly. Results unchanged.
4. **Producers close periods**: utilities keeps consumption by billing month, and the economy
   reads the closed month. One save version, results unchanged.
5. **Construction through commands**: development posts `place-building` requests with the
   developers' account as actor (a non-government actor kind, checked by ownership of the
   account). Changes results only if a developer refusal reason differs, which the commit
   reports.
6. **Population owner**: `population.ts` applies births, deaths, ageing, arrivals, departures
   and evictions as requests; migration, demographics and `demolish` post them. Results
   unchanged.
7. **Building split and readonly context**: service and occupancy move to their owners, road
   access becomes derived, and `SystemContext` types `read` and `own`. One save version, results
   unchanged, and the allowlist empties.
8. **The tick divides an hour**: founding refuses other tick lengths and `minutesBetweenRuns`
   goes. This changes results only for worlds with such ticks, and says so.

### Collisions with civitas-tests' queue

- **Integer money** rewrites `economy.ts` and `world.transfer`.
- **Cause-driven migration** rewrites `migration.ts`.
- **Diagnostics with monthly history** touch every system and the saved shape.

Steps 3 to 8 touch the same files, so they **land after diagnostics**. Steps 1 and 2 add tests
and documentation only and can land now. Diagnostics should go out through one function, so
step 3 can turn it into `ctx.emit` without touching each call site's logic.

Save versions stay in order:

1. money;
2. history;
3. ADR-015's parcels;
4. ADR-016's technology;
5. step 4 here;
6. step 7 here.

ADR-016's step 3 (`capabilitiesOf`) also touches every system; it lands before step 7 here, and
reads content through the [content set](./ADR-026-data-content-packs-without-code.md).

## Alternatives Considered

### Ownership by convention, order unchanged

Document owners and keep `run(world)` with full write access.

- **For**: no refactor, so nothing collides.
- **Against**: nothing prevents the next cross-write, and the meter and cohort problems stay.

### A dataflow scheduler

Systems declare reads and writes, and the engine orders them topologically each tick.

- **For**: order follows declared dependencies.
- **Against**: two systems that need each other form a cycle the scheduler must break by a
  rule, which is a fixed order again. A changed declaration silently reorders the world, and
  results change without any rule changing.

### Event bus with subscribers

Systems publish events and others subscribe, as in an entity–component–system engine.

- **For**: loose coupling.
- **Against**: handler order depends on registration, and reentrancy (an event raised while
  handling one) needs its own ordering rules. Determinism is harder to see, and explanations
  harder to trace.

**Recommendation**: owners, phases and same-tick requests, as decided above.

## References

- [ADR-004](./ADR-004-fixed-system-order-and-calendar.md): the fixed order this keeps inside
  each phase.
- `apps/civitas/docs/design/simulation-principles.md`, "System Boundaries and Dependencies".
- `apps/civitas/docs/roadmap.md`, gaps on cohorts, the meter, developers and the fixed order.

## Notes

The user leaves engine structure to the recommendations (2026-12-20), so this record adopts
owners, phases and same-tick requests, and a tick length that divides an hour. It has no
player-facing question.

### As built (2026-12-20)

Steps 1 to 6 and 8 landed as planned, with these choices made while building:

- **Requests resolve when posted.** `ctx.request(owner, request)` runs the owner's `resolve` at
  once and returns its answer, which keeps the posting order the decision asks for. Migration
  needs how many people actually left before it moves their savings, and a resolver called at
  once can answer that.
- **Owners are objects beside the systems.** `Owner<Request, Answer>` has a name, `owns` and
  `resolve`. `Owners` in `system.ts` types each one's requests and answers, and `OWNERS` in
  `engine.ts` routes them. Construction (`construction.ts`) takes `check-site` and
  `place-building`. Population (`population.ts`) takes `add`, `remove`, `age` and
  `close-month`.
- **Observation goes through `around`.** `Simulation.create` and `restore` take
  `around(actor, phase, run)`, which wraps every phase handler and every request. The bench
  times systems through it, and the ownership test credits a resolver's writes to its owner.
- **The tick length is a type.** `minutesPerTick` is a `TickLength`, one of the divisors of an
  hour. A world can never be founded at any other length, so founding needs no refusal.
- **Moving development to respond changed results**, as step 5 expected: on a month's last tick
  developers now decide after the month settles.

Step 7 was revised. Service shares, occupancy and road access stay on `Building`, and each
field is owned by path (`buildings.*.service` by utilities, `buildings.*.residents` by census).
Moving them would have needed a save version and edits to sixteen modules, the renderer among
them, just as five sessions began building on those fields. The run-time ownership test already
fails CI on any write outside a system's `owns`. A deep-readonly `read` view and a typed `own`
can follow once the building records are next reshaped.
