# AGENTS.md — civitas

Instructions for working in this app. The root `AGENTS.md` still applies; this file covers
what is specific to a deterministic simulation that runs in the visitor's browser.

## What this app is

A city and country simulation game. A TypeScript engine in `app/services/simulation/` owns
every rule and every piece of state; it runs in a Web Worker in the browser and headless in Bun
and Vitest. A Canvas 2D renderer in `resources/components/game/` draws a read-only mirror of
the world, and one Remix route (`/`) serves the page. The Worker on Cloudflare serves HTML and
assets only. Read `docs/architecture.md` before changing how the pieces talk, and
`docs/simulation-rules.md` before changing a rule. The design specifications in `docs/design/`
are the source of truth for where a system goes; keep them as their author wrote them, and
record the staging in `docs/roadmap.md`. Every engine change follows
[`docs/design/simulation-principles.md`](./docs/design/simulation-principles.md).

## Principles

The simulation principles are binding. A change to the engine passes review only when:

- **Every effect comes from a modelled mechanism.** No unexplained multiplier or bonus: a school
  produces educated workers, a park provides recreational space, a road provides access and
  capacity. When an outcome needs a factor, model what the factor stands for.
- **Every coefficient is a named, documented, configurable constant**: an `UPPER_SNAKE_CASE`
  constant with its unit and its reason in JSDoc, or a field of `WorldConfig`, listed in
  `docs/simulation-rules.md`. A bare number inside a formula is a bug.
- **Money and population are conserved, and tests prove it.** The sum of all balances changes
  only at unbounded accounts, and residents change only through births, deaths, migration and
  evictions, each booked with `world.recordPopulation`. A new flow comes with a test asserting
  the invariant across a long run, and joins the checks in `invariants.ts`.
- **Every refusal or shortfall carries a reason the UI can show**: a `RejectionCode` for a
  command, and a structured cause for a service shortfall, a stalled development or a deficit.
  The page reads reasons from the engine and never infers them.
- **Nothing transfers the full state per frame.** The page receives one snapshot, then
  incremental `WorldChange`s; a new piece of state reaches it as a change.
- **A save holds authoritative state only**, versioned and migrated: derived values are rebuilt
  on restore, and a change to the saved shape bumps `version` with a migration in `migrateState`.
- **Every system declares its boundary**: the state it owns, its inputs, its outputs and the
  phase it runs in, in its module JSDoc and in the ownership table of
  `docs/simulation-rules.md`. It writes only the state it owns; it reads anything else, and
  changes another system's state only through a command, a resource request or a scheduled
  event.
- **No circular imports between systems.** A system imports shared helpers (`indicators.ts`,
  `demography.ts`), never another system or `commands.ts`; a value two systems need moves into a
  helper. State another part of the engine owns is reached with `ctx.request(owner, request)`:
  `construction` for sites and buildings, `population` for people. A new owner is an
  `Owner<Request, Answer>` in its own module, typed in `Owners` (`system.ts`) and registered in
  `OWNERS` (`engine.ts`). The ownership allowlist stays empty.
- **Content is data with stable ids**: buildings, technologies, policies and resources are
  catalog entries keyed by an id that never changes once saves reference it. Rename the
  display name, keep the id.
- **No third-party code runs in the engine.** Content packs and scenarios are data; there is
  no plugin runtime, `eval` or dynamic import of user code.
- **A building or vehicle keeps its technology** until it is renovated, replaced or
  decommissioned; a newly available technology changes what gets built next, never what
  already stands.
- **A consequential, hard-to-reverse design choice gets a decision record** in
  `docs/adr/civitas/`, listing the alternatives. A speculative idea stays a proposal in
  `docs/roadmap.md` until it is decided.
- **Who decides what:** an implementation choice (storage, algorithms, save internals,
  ordering) is settled by the agent with its recommendation and recorded. A gameplay rule in
  genuine doubt becomes a per-game setting with a default. Only questions about the game as a
  product or its UX go to the user.
- **Only the coordinating session talks to the user.** Other sessions send their questions to
  the coordinator, which relays them, and never ask the user directly.

## The engine stays portable

- **No DOM, Remix or browser API in the engine.** Nothing under `app/services/simulation/`
  imports `remix/*`, `~/resources/*`, `document`, `window`, `localStorage`,
  `requestAnimationFrame` or `OffscreenCanvas`. `host.ts` may use `setTimeout` and
  `performance.now()` behind its `Clock`; `worker.ts` is the one file that touches the worker
  global `self`.
- **The engine depends on plain data and `@sdxc/*` packages** (`@sdxc/random`, `@sdxc/result`),
  so `Simulation.create()` works in a test with no setup.

## Every change goes through a command or a system

- **A player or a simulated government changes the world with a `Command`.** `planCommand`
  validates against the world and returns a `CommandPlan` (cost, touched tiles, `apply`);
  `executeCommand` plans and then applies. A plan never mutates; `apply` never validates. A new
  action is a new `Command` variant, a `plan…` function and, when it can fail, a new
  `RejectionCode`.
- **Every command names its `actor`**, and the plan checks that government's `Power`, its
  jurisdiction's `bounds` and its account's balance. The player is a government like any other,
  with no special case.
- **Time-driven change is a `System`** in `systems/`: a name, an interval in minutes, the state
  it `owns` and its work per phase, `phases: { allocate({ world }) { … } }`. Register it in
  `SYSTEMS` in `engine.ts`, at the position its inputs require. A tick runs the phases declare,
  allocate, settle, respond and publish; within each, due systems run in `SYSTEMS` order. The
  order is part of the rules (climate → hazards → hydrology → travel → utilities → migration → demographics → census → traffic → education → healthcare →
  development → region → public-finance → economy → opinion → extraction → environment → neighbourhoods → legislature → governance → leasing → reliability → renewal → history): population changes before the census counts it, and the economy bills what the census counted.
- **Write through `World`'s methods** (`setTile`, `addBuilding`, `touchBuilding`,
  `removeBuilding`, `transfer`, `schedule`), which keep the occupancy index and road graph in
  step and record the change for the renderer. After mutating a building in place, call
  `touchBuilding`. Place and remove buildings only with `addBuilding` and `removeBuilding`, in
  tests too: `world.buildings()` keeps its list between those calls, so a building written
  straight into `world.data.buildings` is missing from it.
- **A delayed outcome is a `ScheduledEvent`**, queued with `world.schedule` and handled in
  `engine.ts`'s `handleEvent`.

## Determinism

The same seed and the same commands at the same minutes yield the same `WorldState`.

- **Randomness comes from `world.random(name)`**, one stream per system named after it
  (`world.random("migration")`). A stream is seeded from the world seed and its name, so extra
  draws in one system leave every other system unchanged, and its state is saved.
- **Ids come from `world.nextId(prefix)`**, a counter in the state.
- **The clock is `world.data.time`**, in minutes since the founding. `Math.random`, `Date.now`,
  `new Date()`, `performance.now()` and `crypto` stay out of the engine.
- **Iterate in a stable order**: buildings in insertion order (`world.buildings()`), tiles row by
  row (`rectTiles`), neighbours north, east, south, west (`neighbors`). Sort map keys before
  serialising them.
- **Round whole people with `stochasticRound`** from the system's stream, and split them with
  `splitByProfile`, so counts stay integers that always add up.

## Money

- **Money is whole centavos.** Balances, transfers, ledger entries and command costs are
  integers of centavos; prices, catalog costs and starting funds stay in currency units. Convert
  once, where a charge is made, with `toCentavos(units)` or `roundCentavos(centavos)` from
  `money.ts`, and never add a price in units to an amount in centavos.
- **Money only moves through `world.transfer(from, to, amount, reason)`.** It moves nothing for an
  amount that is no positive safe integer. A transfer books both
  sides of the monthly ledger under `reason`, and a bounded account pays at most what it holds,
  so use the returned amount when a later figure depends on what was actually paid.
- **Unbounded accounts are the edges of the economy**: the external market and the funder
  government's treasury. Every other balance stays at or above zero.
- **Pick a `reason` a ledger reader understands** (`wages`, `rent`, `income-tax`,
  `construction`…) and reuse an existing one when the flow is the same.

## Catalog and scenario are data

- **A new building type is an entry in `BUILDING_TYPES`** in `catalog.ts`: footprint, cost,
  construction days, upkeep, who builds it (`zone` or `government`, with its `zones`) and its
  `capabilities`. Systems read capabilities generically, whatever the type id.
- **A capability is a physical quantity in the documented unit** (kW, m³ a day, residents,
  jobs, people served). A new effect is a new capability in `Capabilities` taught to the system
  that owns it, never a per-type bonus.
- **A new country or starting setup is a `Scenario`** in `scenario.ts`: territories, governments,
  their powers and tax rates, with exactly one `playable` territory, one `player` and one
  `funder`.
- **Tile codes live in `catalog.ts`** (`TERRAIN`, `VEGETATION`, `ZONE`, `ROAD`); a layer holds one
  byte per tile, so a code stays below 256.

## State and saves

- **A save is exactly a `WorldState`**: plain JSON, with no class instances, functions, `Map`s or
  typed arrays. `Simulation.snapshot()` writes one and `Simulation.restore()` resumes it at the
  same minute with the same random streams. Anything a rule reads next tick lives in it.
- **Runtime-only structures are derived** (`World`'s occupancy index, `RoadNetwork`, live
  `SeededRandom` streams) and rebuilt from the state on restore.
- **Changing `WorldState`'s shape** bumps `version` and adds a migration from the previous shape
  in the same change, so existing saves keep loading.

## The renderer owns no state

- **The page's `WorldView` is a mirror**, built from one `snapshot` and kept current by applying
  `changes` in order. Rules, prices and command validity stay in the worker; the page asks with
  a `preview` message and draws the tiles and cost the result returns.
- **A new piece of state the page needs** reaches it as a `WorldChange` variant pushed by the
  `World` method that writes it, then applied in `view.ts`.
- **Colours, labels and sprites live in `resources/components/game/`**, keyed by catalog ids and
  tile codes; the engine carries data only.

## Where code goes

| If the code…                                                   | It goes in                                                                  |
| -------------------------------------------------------------- | --------------------------------------------------------------------------- |
| is a rule that runs on a schedule                              | `app/services/simulation/systems/<name>.ts`                                 |
| validates or applies a player or government action             | `app/services/simulation/commands.ts`                                       |
| is a building type, tile code or capability                    | `app/services/simulation/catalog.ts`, which assembles the core content pack |
| loads, validates or merges content packs                       | `app/services/content/`                                                     |
| is a country's territories and governments                     | `app/services/simulation/scenario.ts`                                       |
| is part of the saved shape                                     | `app/services/simulation/types.ts`                                          |
| is a pure helper over cohorts, geometry, layers or road graphs | `demography.ts`, `geometry.ts`, `layer.ts`, `network.ts`                    |
| is a figure several systems derive from buildings              | `app/services/simulation/indicators.ts`                                     |
| is a message between page and worker                           | `app/services/simulation/protocol.ts`                                       |
| paces the clock or answers messages                            | `app/services/simulation/host.ts`                                           |
| draws, handles input or mirrors the world on the page          | `resources/components/game/`                                                |
| is a `sdxc run` command (headless runs, reports)               | `app/commands/`, via `sdxc make command`                                    |

## Testing

- Engine tests run headless on the threads pool: `vp test run "$PWD/apps/civitas/"` from the
  repo root. Found a world with `Simulation.create({ seed }, { trackChanges: false })`, drive it
  with commands and `advanceTo`, and assert on `snapshot()`.
- Assert determinism directly: two runs from one seed and one command list produce equal
  snapshots, and a save restored mid-run continues to the same end state as the run it was
  taken from.
- **Every system lists its invariants** on `System.invariants`: an `Invariant { name,
  watch(world) => check(world) => string[] }` for each promise about the state it owns (census
  has `workers-accounted`). The harness picks them up with no other wiring, beside
  `ENGINE_INVARIANTS` in `invariants.ts`: money conserved, solvent whole balances, ledger reasons
  netting to zero, buildings within capacity, residents housed, population reconciled with flows.
- `runProperty({ seed, months })` drives random commands and waits, checks every invariant after
  each command and tick, then replays from the founding and from a mid-run save and reports a
  `determinism` or `save-restore` violation with the first differing path. CI runs 4 seeds × 12
  months; `sdxc run invariants --seeds N --months M [--prefix p] [--json]` runs longer and exits
  1 naming the failing seeds.
- The host takes a fake `Clock` and a `post` spy, so pacing and protocol tests run without a
  Worker.
- Canvas drawing that needs a real canvas goes in a `*.browser.test.ts` file.

## Gotchas

- **`world.municipality` is a territory id; `world.data.city.municipality` is an account id.**
  The first scopes population, the second receives taxes and utility bills.
- **A building works only when connected**: operating and on the road component the regional
  highway enters through. An isolated neighbourhood with its own generator houses nobody and
  fills no job.
- **`minutesPerTick` divides 60** (`TICK_LENGTHS`), so every hourly and longer interval lines
  up with ticks; experiment files refuse any other value.
- **Producers keep periods for their consumers**: utilities accumulates into `meter.current` and
  closes it on the economy's calendar into `meter.closed`; a consumer reads closed periods and
  never clears another owner's state. Observe systems through `around`, never by replacing a
  handler.
- **The ledger is published once a month**, when the economy rolls `current` into `previous`;
  the page shows last month's books.
