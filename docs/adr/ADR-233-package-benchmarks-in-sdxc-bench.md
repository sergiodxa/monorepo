# ADR-233: Package Benchmarks Live in `@sdxc/bench`

## Status

**Accepted** - 2026-12-14 (phase 1 implemented; phase 2 pending)

## Background

A package that claims to be the fastest option for its job proves it with a table in its
README: the same cases timed against the npm packages people install instead, on Bun and Node.
[The package benchmarks guide](../guides/package-benchmarks.md) describes the workflow. The
runner that produces those tables grew in `scripts/bench-images/`, named for the image codecs it
started with, and now serves a dozen packages: png, jpeg, webp, font, pdf, raster, image,
threads, zip, crypto, qr, uuid and yaml.

Two things about that home stopped fitting:

- **A central list.** `run.ts` names every compared package in `PACKAGES` and the packages each
  one keeps out of its bundle in `EXTERNAL`. Adding a suite means editing a file no package owns,
  and two sessions adding suites at once edit the same lines.
- **Repository-only code.** Every `bench/cases.ts` imports its types from
  `../../../scripts/bench-images/suite.js`, a path that exists only in this checkout, so a
  package cannot run its own comparison anywhere else, and a published package's suite points
  at nothing.

`@sdxc/bench` already holds the other performance budgets a package keeps (bundle weight and
HTTP latency) and ships the `sdxc-bench` command line.

## Context

### Why a runner of our own, and not Vitest's `bench` alone

Every suite already registers with `vp test bench` through `benchSuite()`, and that stays the
quick loop while iterating. It cannot produce the published table:

- **It runs Node only.** The Vitest pool is Node, so Bun, half of every table, is never measured.
- **It times unbundled source.** A consumer runs our code bundled, with imports resolved and dead
  branches dropped. The table must time what ships: the cases bundled by `bun build` for each
  runtime.
- **It times every library in one process.** A library that warms the JIT, grows the heap or
  starts a worker pool changes the numbers of every library timed after it. The runner times
  each library on each case in a fresh process.
- **It writes nothing.** The README block, with the machine, the runtime versions, the installed
  rival versions, verify verdicts and encoded sizes, would still need a renderer.

The runner also carries what a fair comparison needed over time: a p95 noise check that reruns a
disturbed measurement, a native harness for libraries timed outside JavaScript, an event-loop
block probe for work a server runs between requests, and a verify step that disqualifies a
library whose output differs.

## Decision

The runner moves into `@sdxc/bench`, and each package owns its benchmark code.

### The library

`@sdxc/bench` exports the suite a package declares: `defineCase`, `verifyTask` and the types
`Suite`, `BenchCase`, `Library`, `LibraryDefinition`, `Task` and `SampleOptions`. The new
`@sdxc/bench/vitest` subpath exports `benchSuite()`, with `vitest` an optional peer, so a
package that only declares cases never installs Vitest.

`Suite` gains `external?: string[]`: the packages its bundle leaves out (native addons, and
libraries that read data files beside their own code). The list moves out of the runner and into
the suite it belongs to.

### The command

```sh
sdxc-bench compare [directory] [--runtime bun|node]… [--check] [--json]
```

`compare` finds `<directory>/bench/cases.ts` (default the working directory), bundles it with
the child entry once per runtime, times every library on every case in a fresh process exactly
as the old runner did, and rewrites the block between `<!-- bench:start -->` and
`<!-- bench:end -->` in `<directory>/README.md`. `--check` prints the block instead, `--json`
prints the report. It follows [ADR-187](./ADR-187-package-command-lines.md): the contract in
`src/cli-contract.ts`, one handler in `src/cli-compare.ts`, tests through `invoke()`, exit `0`
done, `1` a README without markers or a failed bundle or child, `2` usage.

The caption, the table rendering and the formatting stay byte-for-byte those of
`scripts/bench-images`: after writing, `compare` runs the nearest installed `vp fmt` on the
README from the folder that installs it, which in this repository is the root, as before.

### `compare` requires Bun

ADR-187 gives every package command line a `#!/usr/bin/env node` entry and Web plus `node:`
APIs only. `compare` is a deliberate exception:

- It bundles each runtime's copy of the cases with `Bun.build`, which targets Bun and Node from
  one API, resolves the package's own `node_modules`, and takes the plugin that keeps a fixture's
  `import.meta.url` pointing at `bench/`.
- The runs are Bun-first: Bun is the runtime this repository develops on, and the table measures
  it beside Node.

The bin keeps its Node shebang, so `weigh` and `http` still run under `npx`. `compare` checks
`process.versions.bun` and, under any other runtime, exits `2` with a message to run it through
`bunx`. A separate bin or a re-exec under Bun would have kept `npx sdxc-bench compare` working
at the cost of a second entry or a hidden child process; the usage error is the simplest shape
that keeps the other commands portable. `sdxc pkg bench compare` already runs package command
lines under Bun when Bun is on `PATH`.

### Discovery instead of a central list

`bun run bench` at the root reads the root `workspaces` globs, finds every workspace with a
`bench/cases.ts`, and runs `compare` in each, one after another. `--only <directory>` narrows it
(repeatable); `--runtime` and `--check` pass through. A package joins by adding its suite.

## Consequences

### Positive

- A package's benchmark is self-contained: cases, rivals as devDependencies, externals and the
  README table all live in the package, and `sdxc-bench compare` runs it from its directory.
- No file lists packages, so parallel work adding suites never collides.
- Published suites import a published package.

### Negative

- `compare` needs Bun even though the rest of `sdxc-bench` runs under Node.
- The parent process imports `bench/cases.ts` once to read `external` before it can bundle, so a
  suite's top-level imports load in the parent as well as in each child.

### Neutral

- The block a run writes is unchanged, so moving a package to the new runner changes no README
  until its numbers are measured again.

## Implementation Plan

### Phase 1: the new home

- [x] Port `suite.ts`, `child.ts`, `table.ts` and `vitest.ts` into `packages/bench/src`, add
      `Suite.external`, export the suite API and the `./vitest` subpath
- [x] Add `sdxc-bench compare` and the root `bun run bench` script
- [x] Prove it on `packages/qr` against `bun run bench:images --only qr --check`

### Phase 2: migrate every suite

For each package with a `bench/cases.ts`:

- [ ] Import `defineCase` and the types from `@sdxc/bench` instead of
      `../../../scripts/bench-images/suite.js`, and add `@sdxc/bench` as a devDependency
- [ ] Move its `EXTERNAL` entry from `scripts/bench-images/run.ts` into `SUITE.external`
- [ ] Import `benchSuite` in `bench/compare.bench.ts` from `@sdxc/bench/vitest`
- [ ] Replace `bun run bench:images` in its README and module comments with `bun run bench`

Then delete `scripts/bench-images/` and the `bench:images` script, and rewrite the package
benchmarks guide around `sdxc-bench compare`.

## Alternatives Considered

- **Vitest `bench` alone** — Node only, unbundled, one process, no README output; kept as the
  iteration loop.
- **Keep `scripts/bench-images` and only drop the central list** — packages would still import a
  repository path, and the runner would stay out of reach of anyone outside this checkout.
- **A new `@sdxc/benchmark` package** — `@sdxc/bench` already owns performance budgets and a
  command line; a second package would split one concern.
- **Bundle with esbuild so `compare` runs under Node** — `@sdxc/bench` already depends on
  esbuild for `weigh`, but the published tables have always come from `bun build`, and the
  runs need Bun anyway to measure it.

## References

- [ADR-187: Package Command Lines](./ADR-187-package-command-lines.md)
- [Package Benchmarks guide](../guides/package-benchmarks.md)
