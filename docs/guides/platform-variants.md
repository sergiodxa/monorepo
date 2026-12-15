# Platform Variants

This document describes how a package uses a faster or non-blocking tool on one runtime
while keeping one public API, through a private `#platform/*` specifier in its
`package.json` `imports` map.

Reach for a variant when a runtime has a native tool that does the same job measurably
faster (`node:zlib`'s CRC-32, Brotli and inflate on Node and Bun) and the output can be held
equal to the portable implementation. When a feature check at load time is enough (a method
on `Uint8Array.prototype`, say), use that instead: a variant is a second implementation to
keep equal.

## Layout

A package with a `#platform/<name>` specifier holds:

```text
src/platform/
  types.ts                 the contract every variant satisfies
  <name>.web.ts            the portable implementation, and the `default` file
  <name>.node.ts           the Node and Bun implementation
  <name>.cases.ts          the cases every variant must pass
  <name>.test.ts           runs the cases on Node and under Bun
  <name>.workers.test.ts   runs the cases in workerd
  <name>.browser.test.ts   runs the cases in Chromium
  <name>.probe.ts          the Bun child process the Node test starts
```

A variant only Bun has (a `Bun.*` call) goes in `<name>.bun.ts`; a variant for workerd under
`nodejs_compat` may point `workerd` at the Node file when its tests pass there.

## The `imports` map

```json
{
	"imports": {
		"#platform/crc32": {
			"workerd": "./src/platform/crc32.web.ts",
			"browser": "./src/platform/crc32.web.ts",
			"bun": "./src/platform/crc32.node.ts",
			"node": "./src/platform/crc32.node.ts",
			"default": "./src/platform/crc32.web.ts"
		}
	}
}
```

- List all five conditions, in this order. A resolver takes the first key it matches:
  wrangler, the Workers test pool and the Cloudflare Vite plugin match `workerd` and
  `browser`, and Bun matches `bun` and `node`, so the more specific key comes first.
- `browser` and `default` point at files with no `node:` import; `default` is the portable
  file, which an unknown runtime (Deno, a bundler with no conditions) gets.
- Node, Bun, Vite, Vitest, wrangler, esbuild and `Bun.build` each apply their own condition,
  so the choice happens when the code is resolved or bundled. A Worker bundle never contains
  the Node file, and no code checks `typeof Bun`.
- The release build rewrites every target to the emitted `./dist/…js` file, and leaves
  `*.cases.ts` and `*.probe.ts` out of `dist/` along with the tests.
- `test/platform-imports.test.ts` fails on a missing or misordered condition, a target that
  does not exist or sits outside `src/platform/`, and a `node:` import in a `browser` or
  `default` file.

## The contract

TypeScript resolves `#platform/*` through the `default` condition, so the portable file's
types are what callers see. Every variant default-exports one object that satisfies the
contract in `types.ts`, which makes a drifting variant a `bun typecheck` error:

```ts
import { crc32 } from "node:zlib";

import type { Crc32Platform } from "./types.js";

export default {
	variant: "node",
	crc32: (bytes: Uint8Array, previous: number) => crc32(bytes, previous),
} satisfies Crc32Platform;
```

Give every member of the portable file the contract's full parameter list and return type,
even a stub that ignores them (`remember: (_key: CryptoKey, _pem: string) => undefined`): the
caller sees that file's inferred types, so a stub with no parameters rejects the arguments
another variant needs, and an `async` member narrows a `string | Promise<string>` result to the
promise, leaving the synchronous branch typed `never`.

`variant` names the file, so the tests can assert which one a runtime resolved. The public
module keeps its own signature and JSDoc and calls through the object:

```ts
import platform from "#platform/crc32";

export function crc32(bytes: Uint8Array, previous = 0): number {
	return platform.crc32(bytes, previous);
}
```

A variant answers what the portable one answers: the same value for a checksum, the same
bytes for a decompression, and a failure with the same `Result` error code where the native
call throws. Wrap the native call in `wrap()` from `@sdxc/result` and map its error.

## Testing

Write the behavior once in `<name>.cases.ts`: an array of named cases, each taking a variant
and answering what it computed beside what it must equal, as plain JSON. The cases import
nothing from `node:`, so every runner can load them; build inputs in code or embed them.

- `<name>.test.ts` imports `./<name>.node.js` and `./<name>.web.js` by path and runs every
  case against both, so Node covers both files. Add tests that hold the variants to identical
  output over the package's fixtures, and corrupt inputs to the same error code. It also
  asserts `#platform/<name>` resolved the `node` variant in the threads pool.
- `<name>.probe.ts` imports `#platform/<name>`, runs the cases and prints the variant and the
  outcomes as JSON (a `.bun.ts` variant that calls a `Bun.*` global fails in the threads pool,
  so the probe is the only place its cases run); `<name>.test.ts` runs it with `bun` in a child process and asserts every
  outcome, so the expectations stay in Vitest.
- `<name>.workers.test.ts` and `<name>.browser.test.ts` import `#platform/<name>`, assert the
  `web` variant, and run every case.

## Measuring

Benchmark the public operation before and after with the variant bundled per runtime
(`bun build --target=bun` and `--target=node`), and put the numbers in the commit body.
