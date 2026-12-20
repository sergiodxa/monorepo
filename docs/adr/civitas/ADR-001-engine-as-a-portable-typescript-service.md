# ADR-001: The Engine as a Portable TypeScript Service

## Status

**Implemented** - 2026-12-20

## Background

Civitas simulates a city tick by tick: networks, a census, development, migration,
demographics and an economy. The same rules must drive the game in the browser, headless runs
from the command line, tests, and future policy experiments that run years of simulated time
in seconds.

## Context

The Worker on Cloudflare only serves the page; the game keeps its state in the visitor's
browser. Running rules on the main thread would compete with drawing, and running them on a
server would need storage and accounts the game does without.

## Decision

The engine is plain TypeScript in `apps/civitas/app/services/simulation/`, with no DOM, Remix
or browser API. Its public surface is `Simulation` (`create`, `restore`, `preview`, `execute`,
`step`, `advance`, `snapshot`, `takeChanges`). In the browser, `SimulationHost` runs it in a
dedicated Web Worker and speaks a message protocol with the page; in Bun and Vitest, code calls
`Simulation` directly. The caller owns pacing: time moves only when it steps the engine.

## Consequences

### Positive

- **One rule set everywhere**: the game, `sdxc run simulate`, tests and experiments run the
  same code.
- **A smooth page**: rules run off the main thread; the page only draws a mirror.
- **Fast experiments**: a headless run steps as fast as the CPU allows.

### Negative

- **A protocol to maintain**: every piece of state the page needs crosses the worker boundary
  as a message.

### Neutral

- **`host.ts` uses timers behind a `Clock`**, and `worker.ts` is the one file touching the worker
  global, so both stay testable in Node.

## Alternatives Considered

- **Rules in the page's main thread**: simpler wiring, but every tick competes with drawing.
- **A server-side simulation**: shared worlds become possible, but it needs storage, accounts
  and a connection to play.
