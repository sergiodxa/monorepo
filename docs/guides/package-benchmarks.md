# Package Benchmarks

This document describes how a package proves it is the fastest option for its job: a list of
cases in `bench/cases.ts`, timed against the npm packages people install for the same work,
and a table in the README that `bun run bench:images` generates from bundled code on Bun and
Node.

The goal for every compared package is to lead each row on both runtimes. When it does not,
optimize it until it does (see [Making the package lead](#making-the-package-lead)), and
reach for a runtime's native tool through a [platform variant](./platform-variants.md) when
that is what wins.

## Layout

```text
packages/<name>/
  bench/
    cases.ts             the suite: every case, every library, read by both runners
    compare.bench.ts     registers the suite with `vp test bench`
    tsconfig.json        only when the package's tsconfig leaves bench/ out
  README.md              `## Performance` with the generated block
scripts/bench-images/
  run.ts                 `bun run bench:images`; lists the compared packages in PACKAGES
  suite.ts               the Suite, BenchCase and defineCase types the cases use
  child.ts               the process that times one library on one case
  table.ts               renders the README block
  vitest.ts              benchSuite(), the Vitest side
```

The runner is named `bench:images` because image codecs came first; it benchmarks any package
listed in `PACKAGES`.

## Choosing the rivals

- Compare against the packages people actually install for the same job, read from npm
  downloads, not the ones that are easy to beat. Two or three is usual.
- Add each as an exact-pinned devDependency of the package, from its directory:
  `bun add -d --exact <rival>`. The table labels each column with the installed version.
- Compare only identical work. Leave out a library that produces something different (nanoid
  generates no UUIDs), or give the case a `verify` that disqualifies differing output.
- Where the libraries differ in a way that matters (a validator that accepts uppercase, a
  library that only writes GIF), say so in the README's prose, and pick inputs every library
  answers the same way.

## `bench/cases.ts`

The file exports `SUITE`, built from cases written with `defineCase`. Cases cover what callers
do with the package's API: the common call at a realistic size first, then the heavy case.

```ts
import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { parse as rivalParse } from "rival";
import { parse } from "../src/index.js";

/** Calls per timed sample, so sub-microsecond work reads in hundredths of a millisecond. */
const TIMES = 1_000;

/** Parsing a config-sized document with each library. */
const PARSE_CASE: BenchCase = defineCase({
	name: "parse a config file",
	input: () => CONFIG_TEXT,
	libraries: [
		{ name: "@sdxc/<name>", run: (input) => parse(input) },
		{ name: "rival", package: "rival", run: (input) => rivalParse(input) },
	],
});

export const SUITE: Suite = { layout: "tables", cases: [PARSE_CASE] };
```

- **The first library is this package** and the reference: a suite's `verify(output, reference)`
  compares every other library's output against it, and a library that throws or differs
  shows a verdict in place of a time.
- **`input`** builds the case's input only in the process that times it; return `undefined` to
  drop the row on a machine that lacks a fixture.
- **`run`** is one timed call. Return its output so the work stays observable. Wrap work that
  takes under a microsecond in a loop of `TIMES` calls and say so in the README.
- **`package`** names the npm package whose installed version labels the column; **`title`**
  overrides the header (`"@sdxc/qr + @sdxc/png"`), with `{version}` where the version goes.
- **`encodes: true`** adds the size of each library's output to the table, for cases that
  write a file.
- **`native: true`** with `measure` times a library outside JavaScript (a C harness), once,
  since its time is the same in every runtime.
- **Suite options:** `layout: "tables"` prints one table per runtime, `"rows"` one table with a
  Runtime column (with `rowHeader` naming the case column); `blocking: true` also records each
  call's longest event-loop stall, for work a server runs between requests.

## `bench/compare.bench.ts`

Every package's file is the same three lines under its module header:

```ts
import { benchSuite } from "../../../scripts/bench-images/vitest.js";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
```

## Registering the package

Add the directory name to `PACKAGES` in `scripts/bench-images/run.ts`. Add it to `EXTERNAL`
only when a rival is a native addon or reads data files beside its own code, which a bundle
cannot carry (`sharp`, `fontkit`).

## Running

```bash
vp test bench --run --project packages packages/<name>/bench   # quick, unbundled, while iterating
bun run bench:images --only <name> --check                     # bundled, prints the block
bun run bench:images --only <name>                             # bundled, rewrites the README
bun run bench:images --only <name> --runtime node              # one runtime
```

`bench:images` bundles the cases with `bun build` for each runtime, as an application ships
them, and times every library on every case in a fresh process: 500 ms of warmup, then at
least 2.5 s and 10 calls. A measurement whose p95 exceeds 1.5× its median reruns up to twice,
and any still noisy is listed at the end. Publish a table only from a run with no noisy rows,
on an idle machine.

## The README

A `## Performance` section, as [the package documentation guide](./package-documentation.md)
describes: a short list of what each row times against whom, any parity caveats, then the
generated block between `<!-- bench:start -->` and `<!-- bench:end -->`. Never edit inside the
markers; rerun the command.

## Making the package lead

1. **Measure first** with `bench:images --only <name> --check` on both runtimes, and keep the
   numbers: every commit body quotes before and after.
2. **Pin behavior before touching a hot path.** Add tests that hold the current output on the
   inputs the change touches (every character position of a validator, every branch of a
   parser), so the fast version must answer exactly as the slow one did.
3. **Optimize** where a profile points: no exceptions thrown and caught on a normal path,
   lookup tables over regular expressions or `Array.from().join()`, one buffer reused across
   calls, work hoisted out of a per-call path. Keep output identical; when a faster shape wins
   on one runtime and loses on the other, keep the one that wins on both.
4. **Try a native tool** where a runtime has one for the same job (`node:zlib`, `node:crypto`,
   `crypto.randomUUID()`, a `Bun.*` API), as a `#platform/*` variant following
   [Platform Variants](./platform-variants.md). Keep it only when it measurably wins and its
   output equals the portable one; workerd may use the Node file under `nodejs_compat` when its
   cases pass there.
5. **Record what didn't win** in the report, so the next attempt starts past it.

## Commits

One commit per kind of change, each scoped to the package with a release-note body:

- `perf(<name>): …` for each optimization, with a before → after table of the rows it moved.
- `perf(<name>): …` for a platform variant, naming the runtimes that get it and its gain.
- `docs(<name>): …` for the suite and the README table; `scripts/bench-images/run.ts` and
  `bun.lock` ride along with it.
