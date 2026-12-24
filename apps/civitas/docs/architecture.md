# Architecture

Civitas is three layers with one direction of authority: the **engine** owns every rule and
every piece of state, the **host** paces it and speaks a message protocol, and the
**renderer** draws a read-only mirror. The Cloudflare Worker serves the page and its assets.

```text
 Browser main thread                         Web Worker
┌───────────────────────────────┐          ┌──────────────────────────────────┐
│ / (Remix page)                │          │ worker.ts                        │
│  └ game island                │ Client-  │  └ SimulationHost  (host.ts)     │
│     ├ WorldView  (view.ts)    │ Message  │     ├ Clock: frames, speed        │
│     ├ camera     (camera.ts)  │ ───────► │     └ Simulation   (engine.ts)    │
│     └ Canvas 2D drawing       │ ◄─────── │        ├ World     (world.ts)     │
│                               │ Worker-  │        ├ commands  (commands.ts)  │
│                               │ Message  │        └ SYSTEMS   (systems/*)    │
└───────────────────────────────┘          └──────────────────────────────────┘
```

## Engine

`app/services/simulation/` minus `host.ts` and `worker.ts`. It is plain TypeScript over plain
data, with `@sdxc/random` for seeded streams and `@sdxc/result` for command outcomes, so it
runs the same in a Web Worker, in Bun and in Vitest.

- **`Simulation`** (`engine.ts`) is the public surface: `create(config, { scenario,
  trackChanges })`, `restore(state)`, `preview(command)`, `execute(command)`, `step()`,
  `advance(ticks)`, `advanceTo(minutes)`, `snapshot()` and `takeChanges()`. Time moves only when
  the caller steps it, so the caller owns pacing.
- **`step()`** advances the clock by `minutesPerTick`, runs every scheduled event now due, then
  the five phases, each running the due systems that take part in it, and records a `time` change
  (plus a `stats` change when any system ran).
- **Commands** (`commands.ts`) are split into plan and apply. `planCommand` checks the actor's
  powers, jurisdiction, site and funds and returns a `CommandPlan` with its cost, the tiles it
  touches and an `apply` closure; `preview` stops there, `execute` calls `apply`. A rejection is
  a `CommandRejected` with a `RejectionCode` the page can branch on.
- **Systems** (`systems/`) are `{ name, interval, owns, phases }`, run phase by phase.
  `boundaries.test.ts` fails on a run-time import cycle, a system importing another system or
  importing `commands.ts`, and `ownership.test.ts` on a system writing state it does not own.
  `Simulation.create` and `restore` take an `around(system, phase, run)` hook, which the
  benchmark uses to time each system and owner. See
  [`simulation-rules.md`](./simulation-rules.md).

## World: runtime versus saved state

`World` (`world.ts`) wraps the saved state with structures that are cheaper to keep live:

| Saved in `WorldState`                           | Kept live by `World`, derived on load        |
| ----------------------------------------------- | -------------------------------------------- |
| `layers`: each layer as base64 chunks           | `TileLayer` objects with `Uint8Array` chunks |
| `random`: each stream's state                   | `SeededRandom` streams, keyed by name        |
| `buildings`: id → building                      | occupancy index: tile → building id          |
| `layers.transport`                              | `RoadNetwork`: road component per tile       |
| everything else (`time`, `accounts`, `events`…) | the same objects, in `world.data`            |

`World.fromJSON(state)` deep-copies a save and rebuilds the live structures; `toJSON()` writes
them back, random streams sorted by name, so a snapshot is a deep copy later ticks leave
untouched. The road graph is rebuilt lazily on the first read after any transport tile changes.

`World`'s methods are the only writers: `setTile`, `addBuilding`, `touchBuilding`,
`removeBuilding`, `transfer`, `schedule`. Each one records what changed.

## Change log

`ChangeLog` (`changes.ts`) collects `WorldChange`s between two flushes:

| Change                                                                               | Pushed by                                                                                                  |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `time`                                                                               | every `step()`                                                                                             |
| `stats`                                                                              | a `step()` in which any system ran                                                                         |
| `tiles`                                                                              | `setTile`, grouped per layer                                                                               |
| `building`                                                                           | `addBuilding`, `touchBuilding`                                                                             |
| `building-removed`                                                                   | `removeBuilding`                                                                                           |
| `account`                                                                            | both sides of every `transfer`                                                                             |
| `government`                                                                         | `set-tax-rate`                                                                                             |
| `ledger`                                                                             | the economy's monthly roll-over                                                                            |
| `history`                                                                            | the history system's monthly record                                                                        |
| `diagnostics`                                                                        | `world.report`, one per record key                                                                         |
| `loan`, `loan-repaid`                                                                | borrowing, instalments and repayments                                                                      |
| `breakdown`                                                                          | a failure that left residents without power or water                                                       |
| `agreement`                                                                          | a transfer agreement proposed, answered, paid or ended                                                     |
| `opinion`                                                                            | a government's monthly approval and its breakdown                                                          |
| `fiscal`                                                                             | a government's month-close accounts: running net and spending, capital, reserve, deficit months, emergency |
| `parcel-removed`                                                                     | a lot removed by dezoning, re-platting or a lease                                                          |
| `deposits`                                                                           | stocks taken from or revealed in a deposit                                                                 |
| `flood`                                                                              | a flood's record: cause, magnitude, tiles, deepest water, buildings, residents displaced                   |
| `bill`, `bill-removed`                                                               | a bill with every bloc's vote and reason; its removal a year after it is decided                           |
| `chamber`                                                                            | a chamber's seats and elections: the next date, the weekly projection and the last result                  |
| `utility-segment`, `utility-segment-removed`, `utility-node`, `utility-node-removed` | a power or water line laid or removed, naming its network                                                  |
| `neighbourhood`                                                                      | a neighbourhood founded, merged, parted or renamed                                                         |
| `decision`                                                                           | a simulated government's rule-based decision                                                               |

Repeated changes to one building or account keep only the latest copy, and tile changes are
emitted first, so a busy frame stays one compact message. A headless run passes
`trackChanges: false` and the log records nothing.

## Modules waiting for their systems

These pure modules in `app/services/simulation/` are built and tested, and no system calls them
yet, so play is unchanged. Each is documented in the rules when a system wires it in.

| Design                       | Modules                                                                                                                                                                                                                                                                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Land and leases (ADR-015)    | `parcels.ts`, `bids.ts`                                                                                                                                                                                                                                                                                                          |
| Transport (ADR-021, ADR-022) | `transit.ts`, `logistics.ts`                                                                                                                                                                                                                                                                                                     |
| Internet and gas (ADR-044)   | `utility-networks.ts` catalog entries for internet and gas, each with a shortage effect                                                                                                                                                                                                                                          |
| Oil and fuel (ADR-045)       | `oil.ts`: a seeded monthly world oil price reverting to 75 a barrel, with supply cuts and gluts that fade over about a year; `fuel.ts`: pump prices passing a third of the wholesale gap through each month plus tax minus subsidy, and the electric share of the fleet following pump price against the household tariff by era |
| Sanitation (ADR-040)         | `sanitation.ts`                                                                                                                                                                                                                                                                                                                  |

## Host

`SimulationHost` (`host.ts`) runs one `Simulation` for one page. It reaches its runtime only
through a `post(message)` function and a `Clock` (`now`, `schedule`), so tests drive it with a
fake clock.

- **Pacing.** At speed 1 one simulated hour takes 250 ms of real time; speeds 2, 3 and 4 run
  4×, 16× and 64× faster. Each frame (about 16 ms) runs the ticks the elapsed time owes, keeps
  the fractional remainder for the next frame, and caps a frame at 64 ticks so a tab waking from
  sleep catches up without freezing.
- **Flushing.** After every command, step and frame that produced changes, the host posts one
  `changes` message, so the page's mirror is at most one flush behind.

`worker.ts` is the Web Worker entry: one host whose `post` is `self.postMessage`.

## Worker protocol

Defined in `protocol.ts`.

Page → worker (`ClientMessage`):

| Message         | Fields               | Answer                                                                                                                                                        |
| --------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `init`          | `config?`, `save?`   | `snapshot`; founds a world, or resumes `save`                                                                                                                 |
| `command`       | `id`, `command`      | `result` with the same `id`, then `changes`                                                                                                                   |
| `preview`       | `id`, `command`      | `result` with the same `id`; the world is unchanged                                                                                                           |
| `set-speed`     | `speed` (0–4)        | frames start or stop                                                                                                                                          |
| `step`          | `ticks`              | `changes`; advances while paused                                                                                                                              |
| `save`          | `id`                 | `saved` with the whole `WorldState`                                                                                                                           |
| `diagnostics`   | `id`                 | `diagnostics` with the same `id`: the current records and sentences                                                                                           |
| `flood-risk`    | `id`                 | `flood-risk` with the same `id`: the 10-year and 100-year depth of every tile; offered when the engine reports the `flood-risk` feature                       |
| `land-value`    | `id`, `use`          | `land-value` with the same `id`: a use's value on every 40 m cell, for the overlay                                                                            |
| `land-value-at` | `id`, `point`, `use` | `land-value-at` with the same `id`: `base`, `raise`, `lower`, `value`, `perSquareMeter` and every effect reaching the place, largest first, naming its source |

Worker → page (`WorkerMessage`): `snapshot { state }`, `warming`, `warmed`,
`changes { changes }`, `result { id, ok, cost?, tiles?, error? }`, `saved { id, state }` and
`diagnostics { id, diagnostics }`.

`init` answers with the whole city in one `snapshot`, then `warming`. The worker then builds the
caches the clock reads (travel times, utility graphs, hazards, neighbourhoods, air and land
values) and posts `warmed`; requests and time wait until then, and the page shows "Preparing the
city…" between the two. At ten million residents the warm takes about 9.6 s.

The snapshot's cost on the page is its structured-clone decode, about 300 ms at ten million
residents, paid in one frame. Nearly all of it is the city's many small objects: utility network
nodes and segments, about 143,000 parcels, buildings and roads. The map layers travel as base64
chunks and take under 1% of it, so a lighter snapshot means fewer or flatter objects, and
transferring the layers as typed arrays gains nothing.

## Renderer

`resources/components/game/` holds the page side:

- **`view.ts`**: `WorldView`, the page's mirror. It is built from a `snapshot` and applies each
  `WorldChange` in order; it holds the layers, buildings, stats, accounts, governments, ledger
  and clock the page draws and lists.
- **`camera.ts`**: pure functions converting between screen pixels and tiles, zooming around a
  point and culling to the visible rectangle.
- **Drawing and input**: a Canvas 2D top-down view of the layers and building footprints, with
  tool input that sends `preview` while dragging and `command` on release.
- **Overlays**: electricity, water, traffic and flood risk, remembered across reloads. Traffic
  colors each road by the share of its capacity the morning peak uses (green below 60%, amber
  from 60%, red from 90%); flood risk tints tiles by depth (bands above 0, 1, 3 and 5 metres),
  for a 10-year or a 100-year storm, re-requested each month while on.

The page holds no rule. A ghost highlight is the `tiles` of a `preview` result; a price shown
before building is its `cost`.

## Openings and developed starts

`applyOpening(sim, steps)` (`simulation/opening.ts`) prepares a world by running a list of
steps: any command, the starter or grid layout, the starter utilities, a waterside pump, or a
generator, `{ type: "generate", generator: "grid-town", version: 1, columns?, rows?, services? }`
(another version is refused with `unknown-version`). With `services: true` the grid town adds a
civic block holding a school, a clinic and a park, a park in the middle of each home and shop
block, and grades its mixed-use blocks level. The step schema and the generator table live in
`opening-schema.ts`. It reports every refusal, and a refused step stops none of the others.

`foundScenario(config, scenario, options)` (`founding.ts`) founds a developed start
([ADR-027](../../../docs/adr/civitas/ADR-027-scenarios-that-start-developed.md), steps 1–7). A
scenario may carry:

- `opening`: steps that stand built at minute 0, paid as founding capital (ledger `founding`);
- `population` by age band, booked under the `founding` flow;
- `balances` in currency units by government id, `households` or `businesses`;
- `start`, a saved state to begin from, with `warmupMonths`.

`Simulation.settle()` then runs the allocate phase once, and every founding ends with
`checkWorld` (`start.ts`): every engine invariant plus dangling ids (player government, owners,
events, territories). `startFromState(state)` applies the same check to a stored start.
Refusals: `invalid-scenario`, `opening-refused` (naming the step), `unknown-account` and
`invalid-world`. A scenario with nothing developed founds exactly as before.

Besides Argentina's empty map, which the New city screen offers, the core content holds
`buenos-aires` ("Buenos Aires, developed"): Argentina with the civic grid town generated
at founding, a city treasury of 2,000,000, and two simulated years of growth before the player
takes over, so its residents (about 400, from 319 to 499 by seed) arrive with homes and ledger
entries, every pupil enrolled and all care treated. It founds in about a second and a half and runs headless with
`sdxc run simulate --scenario buenos-aires`.

A scenario file is a content pack holding exactly one scenario
([ADR-026](../../../docs/adr/civitas/ADR-026-data-content-packs-without-code.md), step 7);
`Simulation.create` and `foundScenario` take a `content` option. `sdxc run scenario validate`
checks a file (`--content`, `--seed`, `--json`), and `sdxc run scenario capture --from <save>`
prints a pack whose scenario `<pack>/city` starts from the save. `simulate`, `bench` and
`experiment` take `--scenario <id|file>` and repeatable `--content <pack>`; a developed scenario
replaces the starter layout or the bench's grid city, and `simulate --json` reports `scenario`,
with `layout` null for a developed start. An experiment's base may set `content` (paths relative
to the definition) and `scenario`.

For runs that need a city to keep growing, `playMonths(sim, months, options)` in
`services/experiments/player.ts` plays a scripted player: it zones a street block for each 100
of unmet demand (up to 6 a month per market), adds water pumps whenever demand goes unmet, and
powers the city with the smallest regional grid contract that covers the shortfall (`power:
"diesel"` keeps generators), relays full line segments in the next larger design, and opens
schools and clinics as residents go unserved. Under `finances: "careful"` (the default) it moves
its city's tax a point a month to keep between one and eighteen months of costs, and builds only
while a year of running costs, staff wages included, stays in the treasury, spending the capital
fund first; `"spendthrift"` levies no tax of its own, opens services whenever it can pay and
borrows for the deficits. Under a sewer requirement of `dense` or `everywhere` it sewers the city
from 4,000 residents: an outfall beside water, sewers under every street (or the neighbourhoods
developers wait on when the whole city costs more than its reserve), then lagoons and a
treatment plant as sewage grows (`sewers: false` turns that off). `streets: "careless"` lays homes on one grid and
jobs on their own grid four blocks south of the main street, joined by one avenue across two
empty rows, and each month demolishes any other road that comes to join the two grids, such as a
street laid to reach a new pump, so the avenue stays their only link; `"good"` an avenue every seventh street with jobs among the homes, to grow comparable cities for
traffic; unset, it plays as before. A new
block must touch an existing street with its corners within a road's climb. When the city runs
out of room inside its limits, it buys the province parcel nearest the town it can pay for,
skipping parcels that are mostly water, and builds denser only when none is for sale; a city on
a limited map then grows like one on an open map. On today's rules a well-run default game
(seed `growth`, 512 × 384, normal pace, limits on) reaches 6,008 residents at year 8 and about
18,700 at year 12; a test holds it above 4,200 at year 8 with no water or power network running
while serving nobody. It changes nothing in a game.

## Engine versions

A save keeps playing on the engine it started with
([ADR-043](../../../docs/adr/civitas/ADR-043-archived-engines-chosen-by-results-fingerprint.md), from ADR-026).

- **Handshake**, frozen for every engine: the page sends `{ type: "hello" }` and the engine
  answers `{ type: "ready", engine, protocol, features }`. `PROTOCOL_VERSION` is 1, and the page
  keeps one adapter per protocol in `app/services/engines/adapters.ts`.
- **Save file**: `{ format: 1, engine, state }`; a bare older state reads as engine `dev`.
- **Choosing an engine**: a save runs on the engine it names. A new game takes the newest
  archived engine in production, or the page's own build in development or before the first
  freeze.
- **Archive**: `sdxc run engine freeze` builds `public/engines/<YYYY.M.D[.n]>/worker.js`, never
  overwritten, and lists it in `config/engines.json` with its protocol, features and results
  fingerprint. `/engines/*` is served with an immutable cache.
- **Status and deploy**: `sdxc run engine status` compares the current engine with the archive,
  and deploy refuses a changed engine once any engine is archived.

## Server

The Worker (`bootstrap/worker.ts`) runs the router in `app/initializers/router.tsx`: logging,
tracing, cross-origin protection, CSP with a nonce, security headers, the assets resolver and
HTML rendering. `routes/web.ts` declares `/` (the game), `/health` and the pictures of the wiki,
whose pages (`docs/wiki.md`) are under `/wiki` and cached for every reader. There is no session,
database or form parsing: the game's state stays in the visitor's browser.
