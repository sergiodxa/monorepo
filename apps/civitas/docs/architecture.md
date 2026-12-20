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
  every system in `SYSTEMS` whose interval divides the new minute, and records a `time` change
  (plus a `stats` change when any system ran).
- **Commands** (`commands.ts`) are split into plan and apply. `planCommand` checks the actor's
  powers, jurisdiction, site and funds and returns a `CommandPlan` with its cost, the tiles it
  touches and an `apply` closure; `preview` stops there, `execute` calls `apply`. A rejection is
  a `CommandRejected` with a `RejectionCode` the page can branch on.
- **Systems** (`systems/`) are `{ name, interval, owns, phases }`, run phase by phase.
  `boundaries.test.ts` fails on a run-time import cycle, a system importing another system or
  importing `commands.ts`, and `ownership.test.ts` on a system writing state it does not own.
  `Simulation.create` and `restore` take an `around(system, phase, run)` hook, which the
  benchmark uses to time each handler. See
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

| Change             | Pushed by                           |
| ------------------ | ----------------------------------- |
| `time`             | every `step()`                      |
| `stats`            | a `step()` in which any system ran  |
| `tiles`            | `setTile`, grouped per layer        |
| `building`         | `addBuilding`, `touchBuilding`      |
| `building-removed` | `removeBuilding`                    |
| `account`          | both sides of every `transfer`      |
| `government`       | `set-tax-rate`                      |
| `ledger`           | the economy's monthly roll-over     |
| `history`          | the history system's monthly record |
| `diagnostics`      | `world.report`, one per record key  |

Repeated changes to one building or account keep only the latest copy, and tile changes are
emitted first, so a busy frame stays one compact message. A headless run passes
`trackChanges: false` and the log records nothing.

## Modules waiting for their systems

These pure modules in `app/services/simulation/` are built and tested, and no system calls them
yet, so play is unchanged. Each is documented in the rules when a system wires it in.

| Design                                        | Modules                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------ |
| Land and leases (ADR-015)                     | `parcels.ts`, `appraisal.ts`, `leases.ts`, `land-prices.ts`, `bids.ts`   |
| Technology (ADR-016)                          | `technology.ts`                                                          |
| Reliability (ADR-018)                         | `reliability.ts`                                                         |
| Education and healthcare (ADR-033 to ADR-035) | `qualifications.ts`, `access.ts`, `care.ts`, `claims.ts`, `schooling.ts` |
| Transport (ADR-019 to ADR-023)                | `graph.ts`, `roads.ts`, `traffic.ts`, `transit.ts`, `logistics.ts`       |
| Climate and water (ADR-036)                   | `climate.ts`, `hydrology.ts`                                             |
| Soil and deposits (ADR-037)                   | `soil.ts`, `resources.ts`                                                |
| Floods and hazards (ADR-038)                  | `hazards.ts`, `basins.ts`, `flood.ts`                                    |
| Emissions (ADR-039)                           | `environment.ts`                                                         |
| Sanitation (ADR-040)                          | `sanitation.ts`                                                          |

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

| Message       | Fields             | Answer                                                              |
| ------------- | ------------------ | ------------------------------------------------------------------- |
| `init`        | `config?`, `save?` | `snapshot`; founds a world, or resumes `save`                       |
| `command`     | `id`, `command`    | `result` with the same `id`, then `changes`                         |
| `preview`     | `id`, `command`    | `result` with the same `id`; the world is unchanged                 |
| `set-speed`   | `speed` (0–4)      | frames start or stop                                                |
| `step`        | `ticks`            | `changes`; advances while paused                                    |
| `save`        | `id`               | `saved` with the whole `WorldState`                                 |
| `diagnostics` | `id`               | `diagnostics` with the same `id`: the current records and sentences |

Worker → page (`WorkerMessage`): `snapshot { state }`, `changes { changes }`,
`result { id, ok, cost?, tiles?, error? }`, `saved { id, state }` and
`diagnostics { id, diagnostics }`.

## Renderer

`resources/components/game/` holds the page side:

- **`view.ts`**: `WorldView`, the page's mirror. It is built from a `snapshot` and applies each
  `WorldChange` in order; it holds the layers, buildings, stats, accounts, governments, ledger
  and clock the page draws and lists.
- **`camera.ts`**: pure functions converting between screen pixels and tiles, zooming around a
  point and culling to the visible rectangle.
- **Drawing and input**: a Canvas 2D top-down view of the layers and building footprints, with
  tool input that sends `preview` while dragging and `command` on release.

The page holds no rule. A ghost highlight is the `tiles` of a `preview` result; a price shown
before building is its `cost`.

## Server

The Worker (`bootstrap/worker.ts`) runs the router in `app/initializers/router.tsx`: logging,
tracing, cross-origin protection, CSP with a nonce, security headers, the assets resolver and
HTML rendering. `routes/web.ts` declares `/` (the game) and `/health`. There is no session,
database or form parsing: the game's state stays in the visitor's browser.
