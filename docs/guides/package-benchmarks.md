# Package Benchmarks

This document describes how a package proves it is the fastest option for its job: a list of
cases in `bench/cases.ts`, timed against the npm packages people install for the same work by
`sdxc-bench compare` from `@sdxc/bench`, and a table in the README generated from bundled code
on Bun and Node.

The goal for every compared package is to lead each row on both runtimes. When it does not,
optimize it until it does (see [Making the package lead](#making-the-package-lead)), and
reach for a runtime's native tool through a [platform variant](./platform-variants.md) when
that is what wins.

## Layout

Everything lives in the package; nothing central lists it.

```text
packages/<name>/
  bench/
    cases.ts             exports SUITE: every case and library, read by both runners
    compare.bench.ts     registers SUITE with `vp test bench`
    tsconfig.json        only when the package's tsconfig leaves bench/ out
  package.json           devDependencies: @sdxc/bench and each rival, exact-pinned
  README.md              `## Performance` with the generated block
```

Add `"@sdxc/bench": "workspace:*"` to the package's `devDependencies` and run `bun install`. A
`bench/tsconfig.json`, when needed, is `{ "extends": "../../../tsconfig.json", "include":
["./**/*", "../src/**/*"] }`. The root `bun run bench` finds every workspace with a
`bench/cases.ts`, so creating the file registers the package.

## Choosing the rivals

- Compare against the packages people actually install for the same job, read from npm
  downloads, not the ones that are easy to beat. Two or three is usual.
- Add each as an exact-pinned devDependency, from the package directory:
  `bun add -d --exact <rival>`. The table labels each column with the installed version. A
  rival that ships no types gets a `declare module "<rival>"` file in `bench/` covering only the
  calls the suite makes. A rival the package already lists (for parity tests) moves to its
  latest version, so rerun the package's tests: assertions about the rival's old answers can
  fail where a release fixed them.
- A rival whose `main` is a UMD build that `require`s its own files by relative path
  (jsonc-parser) loads in the Bun bundle and fails in the Node one with `Cannot find module`.
  Import its ESM build by path instead (`jsonc-parser/lib/esm/main.js`, from its `module`
  field), which carries its own types.
  A rival that loads its parts through a loader `require`ing files by computed path (Prism's
  `prismjs/components/index.js`) leaves them out of the bundle: import each part's file after
  the core instead (`import "prismjs/components/prism-typescript.js"`).
- Compare only identical work. Leave out a library that produces something different (nanoid
  generates no UUIDs), or give the suite a `verify` that disqualifies differing output. Leave a
  library out of a single row, too, when its own representation would make that row time no
  code of its own (sorting a library's ids when they are plain strings times
  `Array.prototype.sort`), and say so in the README. A decoder that returns byte strings as
  views into its input, where the package copies them, does none of a byte-string row's work.
- Where the libraries differ in a way that matters (a validator that accepts uppercase, a
  library that only writes GIF), say so in the README's prose, and pick inputs every library
  answers the same way.
- A library that caches what it computed for an input (cron-schedule keeps zone offsets by
  exact instant) answers the runner's repeated calls from that cache. Say in the README that
  the rows time a warm cache, as a long-running process sees it.

## `bench/cases.ts`

The file exports `SUITE`, built from cases written with `defineCase`. Cases cover what callers
do with the package's API: the common call at a realistic size first, then the heavy case.

```ts
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { parse as rivalParse } from "rival";

import { parse } from "../src/index.js";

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

- **The first library is this package** and the reference: `verify(output, reference)` returns
  why another library's output differs from it, or `undefined`. A library that throws or
  differs shows a verdict in place of a time. `verify` is an option of the `Suite`, not of a
  case, and checks every case, so in a suite whose libraries answer some cases in their own
  shapes, it returns `undefined` for the outputs it can't compare. When the libraries model the
  same result differently (a `Map` against an object, a `Symbol` against a class), have `verify`
  bring both to one neutral form and compare that. When the outputs differ on every call by
  design (a signature carries its creation time and a random salt), check them where they meet
  instead: in an async `input`, make one with each library, have the other accept it, and throw
  when it does not, so every process proves the row times interoperable work before timing it. Tell their values apart with `instanceof` on
  the classes `cases.ts` imports, never `constructor.name`: the bundle renames a class whose
  name two libraries share (`DisplayString` becomes `DisplayString2`), so a name check passes
  unbundled and fails in `bun run bench`.
  When every library writes markup of its own shape (a highlighter's spans and classes),
  compare what a reader sees: drop tags with a pattern that skips quoted attribute values,
  which may hold a raw `>`, decode named and numeric entities once (Shiki writes `<` as
  `&#x3C;`), and compare that to the reference's text. Put `&`, `<` and `>` in the input, so a
  library that skips escaping decodes to different text and fails.
- **`input`** builds the case's input only in the process that times it; return `undefined` to
  drop the row on a machine that lacks a fixture. Read fixtures with
  `new URL("./fixtures/x", import.meta.url)`: files in `bench/` keep their own URL when bundled.
  Text fixtures in a format the formatter reads (`.json`, `.jsonc`, `.yaml`, `.md`) get an
  entry in `fmt.ignorePatterns` in the root `vite.config.ts`, so they stay as their authors
  wrote them. Strings a generator builds with `+` or template literals are ropes until first
  read, and a `charCodeAt` loop over them ran a quarter slower on V8 than over the flat strings
  `JSON.parse` or a file read hands a caller: return generated text through
  `JSON.parse(JSON.stringify(list))`. Text from a native encoder needs the same: on V8 a string
  `Uint8Array.prototype.toBase64` returned decoded a third slower in a `charCodeAt` loop.
- **`run`** is one timed call. Return its output so the work stays observable. Wrap work that
  takes under a microsecond in a loop of a `TIMES` constant and say so in the README. An async
  call of a few dozen microseconds (a signature check) prints as `0.03` against `0.05`, where the
  table's two decimals hide the lead or show a tie: await it ×100 in sequence inside `run` and
  name the row `×100`. Size a call
  that allocates many small strings or objects to a few milliseconds: at a fraction of one, a
  minor collection lands inside some calls and not others, and Bun reports the row as noisy.
  When the output is a string per input (100,000 formatted messages), grow the call by
  repeating passes over a thousand inputs and return the last pass: retaining every string
  left rows noisy after reruns, and one retained pass held them steady.
  `run` may return a promise, which the runner awaits, so a streaming case drains its stream
  inside the call. When each library times work on its own prepared form of the input (a
  compiled template, a built formatter), build it on the first call and keep it in the
  closure: the warmup pays for it, and `input` stays the one input every library shares.
  A rival whose instance can only be built asynchronously (Shiki's highlighter) gets the same
  treatment: keep it on a module-level object, return the build's promise from the first call
  only, and run every later call synchronously on the built instance.
  When the calls produce strings, read one character of each (`charCodeAt`) and keep the sum
  observable on a module-level object: a library that builds its string with `+` hands back a
  rope that only the reader flattens, and unread it looks faster than one that returns a flat
  string. A generated UUID read once took four times as long on Node as unread.
- **`package`** names the npm package whose installed version labels the column; **`title`**
  overrides the header (`"@sdxc/qr + @sdxc/png"`), with `{version}` where the version goes.
- **`encodes: true`** adds the size of each library's output to the table, for cases that
  write a file.
- **`native: true`** with `measure(input, options)` and `version()` times a library outside
  JavaScript (a C harness), once, since its time is the same in every runtime.
- **Suite options:** `layout: "tables"` prints one table per runtime, `"rows"` one table with a
  Runtime column (with `rowHeader` naming the case column); `blocking: true` also records each
  call's longest event-loop stall, for work a server runs between requests; `external` lists
  packages loaded from `node_modules` instead of bundled: native addons and libraries that read
  data files beside their own code (`["sharp"]`, `["fontkit"]`), as a consumer's bundler also
  leaves them out.

The runner imports `cases.ts` once in its own process to read `external`, so keep top-level code
to declarations and build inputs inside `input`. A large suite may split its cases across files
in `bench/` and gather them in `cases.ts`.

## `bench/compare.bench.ts`

Vitest collects only `*.bench.ts`, so every package keeps this file, three lines under its
module header:

```ts
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
```

## Running

`sdxc-bench compare` needs Bun: it bundles the cases with `Bun.build`, and exits 2 under Node.

```bash
vp test bench --run --project "packages (bench)" packages/<name>/bench   # quick, unbundled, while iterating
bun run bench --only <name> --check --case parse --library "@sdxc/<name>" --library <rival>
bun run bench --only <name> --check                            # bundled, prints the block
bun run bench --only <name>                                    # bundled, rewrites the README
bun run bench --only <name> --runtime node                     # one runtime
bun run bench                                                  # every package with a suite
```

Iterate on the rows you are changing: `vp test bench` for a quick unbundled read, or the
bundled runner narrowed with `--case` (a case whose name contains the text, case ignored) and
`--library` (the library with exactly that name, as its column is keyed), each repeatable,
against `@sdxc/<name>` and the fastest rival. A filtered run prints only and needs `--check`,
since a partial table is never published. Run the full suite once, without filters, to write the
README.

`bun run bench` runs this checkout's `sdxc-bench compare <workspace>` for every workspace with a
`bench/cases.ts`, in order; `--only` takes a directory name and repeats, `--runtime` (`bun` or
`node`) repeats, `--check` prints a `## packages/<name>` heading before each block, and
`--case` and `--library` pass through. It exits with the worst code any run returned, and 2 on an
unknown flag or name, or on a filter without `--check`. From a package directory,
`bunx --bun sdxc-bench compare [directory] [--runtime bun|node]… [--check] [--case <text>]…
[--library <name>]… [--json]`
does the same for one package (`--bun` matters: the bin's `node` shebang would start Node);
`--json` prints the block, the noisy rows and every measurement.
`compare` exits 2 outside Bun, on an unknown runtime, without `bench/cases.ts`, on a filter that
matches nothing or a filter without `--check`, and 1 when the README has no markers or a bundle
or child process fails.

Each runtime gets its own bundle, as an application ships it, built and run with
`NODE_ENV=production` so React and others use their production build, and every library on every
case runs in a fresh process: at least 3 calls and 200 ms of warmup, then timed calls until the median
settles. Once 30 calls and 300 ms are timed, the run stops when the median of all calls is within
1% of the median of the first half; it stops at 2.5 s at the latest, after at least 10 calls,
however long each takes. A call of a few milliseconds finishes in well under a second. A
measurement whose p95 exceeds 1.5× its median reruns up to twice on a run that writes the README;
`--check` lists it without rerunning. Publish a table only from a run with no noisy rows, on an
idle machine.

## The README

A `## Performance` section, as [the package documentation guide](./package-documentation.md)
describes: a short list of what each row times against whom, any parity caveats, then an empty
`<!-- bench:start -->` / `<!-- bench:end -->` pair that the first `bun run bench --only <name>`
fills. The block opens with the machine, runtimes and method; never edit inside the markers,
rerun the command.

## Making the package lead

1. **Measure first** with `bun run bench --only <name> --check` on both runtimes, and keep the
   numbers: every commit body quotes before and after. While changing a hot path, rerun only its
   rows with `--case` and `--library` (see [Running](#running)) against the fastest rival, and
   run the full suite again for the after numbers. When the suite changed while you iterated
   (bigger inputs, a ×N repeat), take the before numbers again on the final suite: write the
   original files back with `git show HEAD:<path> > <path>`, run with `--library "@sdxc/<name>"`,
   and restore your copies, so each commit compares one suite with itself.
2. **Pin behavior before touching a hot path.** Add tests that hold the current output on the
   inputs the change touches (every character position of a validator, every branch of a
   parser), so the fast version must answer exactly as the slow one did.
3. **Optimize** where a profile points: no exceptions thrown and caught on a normal path,
   lookup tables over regular expressions or `Array.from().join()`, one buffer reused across
   calls, work hoisted out of a per-call path. Keep output identical; when a faster shape wins
   on one runtime and loses on the other, keep the one that wins on both. Build every object of
   one type as a literal with the same keys in the same order, whichever function returns it,
   or code that reads them from two producers slows down. Compare ways of building a string
   with the result read once (`out.charCodeAt(0)`): `+=` returns a rope whose copying the
   timed call never pays, and the caller does.
   Time each candidate in a process of its own, as the runner does: a harness that times several
   in one process shares a heap whose collections land on whichever runs later, and it can rank
   two shapes the other way round. On JavaScriptCore a template literal joins three strings
   faster than `+` with a variable operand, and `x !== 0 || 1 / x > 0` tells `-0` apart faster
   than `Object.is`. V8 keeps a typed array of up to 64 bytes on the heap, so a
   `slice` past that size pays for a backing store of its own.
   Confirm a helper that wins on its own by timing the whole call too: a line splitter built
   on `indexOf` ran five times faster than a `charCodeAt` loop alone on V8 and slowed the
   whole Markdown parse by a tenth. Escaping many short runs of one source (tokens, text
   nodes), find the next character to escape in the source once, with a global expression's
   `lastIndex`, and escape only the runs that reach it: a `/[&<>]/` test on every token was a
   twelfth of a highlight on V8. A character test with a `\p{…}` class under the `u` flag
   costs a call into the regular expression engine every time; answer ASCII from a 128-entry
   table built once from the same expression, and ask the expression only past it. A parser
   that tries a chain of rules on every line or character skips the chain when the first
   character can open none of them.
   A package with a size budget weighs it the way its test does, under Node: Bun's gzip writes
   a few hundred bytes more for the same bundle, so a Bun script reads a passing entry as over.
   In date work, `Intl.DateTimeFormat#formatToParts` on every wall-clock read is usually the
   whole cost. Read a zone's offset once per hour and keep it (no zone moves its clock twice
   within an hour, so equal offsets at both ends hold throughout); locate a change inside an
   hour by bisecting whole seconds; then read wall clocks with arithmetic. Check the result
   against the `Intl` answer in every zone `Intl.supportedValuesOf("timeZone")` lists, on Node
   and Bun.
4. **Try a native tool** where a runtime has one for the same job (`node:zlib`, `node:crypto`,
   `crypto.randomUUID()`, a `Bun.*` API), as a `#platform/*` variant following
   [Platform Variants](./platform-variants.md). Keep it only when it measurably wins and its
   output equals the portable one; workerd may use the Node file under `nodejs_compat` when its
   cases pass there. Find the length where a native call overtakes a JavaScript loop with the
   content the rows hold: `Buffer#utf8Write` led every loop on ASCII text and tied
   `TextEncoder#encodeInto` on accented text.
   When two pure-JavaScript shapes win on different engines (a `charCodeAt` loop on
   JavaScriptCore, `indexOf` on V8), a variant may carry which one the shared code takes, so the
   hot loop stays in one function.
   On V8, `atob` decodes a base64url segment shorter than about 128 characters faster than
   `Uint8Array.fromBase64`, which JavaScriptCore runs faster at every length; the two accept the
   same segments once `+` and `/` are refused. `Buffer.byteLength(text, "utf8") === text.length`
   tells ASCII text apart faster than a regular expression or a loop on both. Node prints a
   DEP0204 warning when `KeyObject.from` converts a non-extractable `CryptoKey`, so convert only
   extractable keys and keep Web Crypto for the rest.
   `Bun.escapeHTML` escapes a short string about a third faster than three `replaceAll` calls,
   and also escapes quotes, which a variant that keeps them writes back; it shows in a row only
   when many runs hold a character to escape.
5. **Keep the reference library behind a fast path** where the package sits on a library whose
   answers are its contract (jose for `@sdxc/jwt`): run the common inputs on a fast path that
   reproduces the library's checks, their order and its error classes and messages, and hand
   every other input to the library itself. Pin today's answers first, and add a seeded differential test
   that mutates valid inputs and compares the two, so the fast path can only accept what the
   library accepts and fail as it fails.
6. **Record what didn't win** in the report, so the next attempt starts past it.

## Commits

One commit per kind of change, each scoped to the package with a release-note body. Commit with
`git commit --only <paths>`, which leaves other sessions' staged work alone; it refuses a path
git does not track yet, so mark new files with `git add -N <paths>` first.

- `docs(<name>): …` for the suite and the README table; `bench/`, the `package.json`
  devDependencies and their `bun.lock` hunk ride along with it.
- `perf(<name>): …` for each optimization, with a before → after table of the rows it moved.
- `perf(<name>): …` for a platform variant, naming the runtimes that get it and its gain.
- A fix to the runner itself is a separate `fix(bench): …` commit.
