# ADR-227: Image and Document Work Uses Each Runtime's Best Tools, Runs on Threads Where They Exist, and Resizes

## Status

**Accepted** - 2026-12-13

## Background

[ADR-226](./ADR-226-fast-sliced-streaming-image-codecs.md) made the codecs fast and sliced, so
they share the thread instead of holding it. Slicing bounds how long one step blocks, but it
does not lower the CPU time: a 3000 × 2000 WebP decode is still about 135 ms of work on the
request's thread, and a whole social card about 90 ms. The packages replace react-pdf, satori
and sharp in real servers, where that thread also answers every other request.

A measurement of the three workloads those servers run (a 1200 × 630 card drawing up to 10
fetched images, a text-heavy invoice of 3–30 pages, and an A2 campaign poster with large JPEG,
PNG and WebP images) found three things the current design cannot fix on its own:

- Each runtime has a faster or non-blocking tool for some steps (`node:zlib` compresses on
  libuv's thread pool, Bun has native `deflate`/`inflate` and CRC-32), but the packages use the
  one web API every runtime shares.
- Node, Bun and browsers have threads, and a hop to a warm worker is nearly free, but nothing
  uses them.
- No package resizes. A 1200 px photo drawn into a 420 px slot aliases, and a poster carries
  about 1.4× the pixels 300 dpi print needs.

## Context

Measured on an Apple M5, Bun 1.4.2 and Node 26, warm medians:

| Step                                        | Bun     | Node    | Longest block |
| ------------------------------------------- | ------- | ------- | ------------- |
| decode 10 card images (fetched in parallel) | 42 ms   | 47 ms   | 10–15 ms      |
| full-canvas gradient fill (one call)        | 13 ms   | 18 ms   | 13–26 ms      |
| JPEG encode, 1200 × 630, q86 4:4:4          | 10.5 ms | 15.7 ms | 10–19 ms      |
| WebP decode, 3000 × 2000                    | 134 ms  | 159 ms  | sliced        |
| Lanczos-3 downscale, card photo             | 12 ms   | 15 ms   | all of it     |

| Thread cost                                                | Bun            | Node           |
| ---------------------------------------------------------- | -------------- | -------------- |
| cold start, worker importing raster + font + png           | 8.5 ms         | 7.3 ms         |
| round trip, 1200 × 630 RGBA, copied / transferred          | 0.52 / 0.21 ms | 0.33 / 0.03 ms |
| `SharedArrayBuffer` hand-off                               | 0.08 ms        | 0.01 ms        |
| card draw + PNG in a warm worker: wall / main-thread block | 23 / 1.3 ms    | 29 / 6.8 ms    |

So a job of about 10 ms of CPU or more is worth sending to a thread, a job under 2–3 ms is
not, and slicing covers the ones in between and every job on Cloudflare Workers, which have
no threads.

## Decision

### 1. A package picks its internals per runtime through `imports` conditions

A package that has a faster or non-blocking tool on some runtime keeps one public API and maps
a private specifier to one file per runtime:

```jsonc
"imports": {
	"#platform/zlib": {
		"bun": "./src/platform/zlib.bun.ts",
		"node": "./src/platform/zlib.node.ts",
		"workerd": "./src/platform/zlib.web.ts",
		"browser": "./src/platform/zlib.web.ts",
		"default": "./src/platform/zlib.web.ts"
	}
}
```

- Bun, Node, wrangler and Vite each resolve their own condition, so the choice happens at
  resolve or bundle time. A Worker bundle never contains a `node:` import, and no call checks
  `typeof Bun`.
- Every variant exports the same functions with the same types; the `default` file is the web
  implementation and is what TypeScript checks the others against.
- The same test suite runs against every variant: the threads pool for Node, a
  `*.workers.test.ts` file for workerd, a `*.browser.test.ts` file for browsers, and a Bun child
  process that reports JSON for Bun. A variant's output must match the web variant's: byte for
  byte for a checksum, and after a round trip for compressed data.
- First uses: deflate and inflate in `@sdxc/png` and `@sdxc/pdf` (`node:zlib` async on Node,
  native calls on Bun for pieces small enough to stay inline), CRC-32 in `@sdxc/png`
  (`zlib.crc32`, `Bun.hash.crc32`), and the slicer's yield in `@sdxc/image`. A survey of every
  package for further candidates feeds this list.

### 2. `@sdxc/threads` runs a job on a warm worker where the runtime has threads

A new package owns one lazily started pool per process (or page):

```ts
import { createThreads, lazy } from "@sdxc/threads";

let threads = createThreads({ tasks: taskset });
threads.map(
	taskset.images.decode,
	lazy(() => import("./tasks/images/decode.js")),
);

let result = await threads.offload(taskset.images.decode, {
	args: [bytes],
	signal,
	transfer: [bytes.buffer],
});
```

- Workers start on first use, default to `min(4, cores - 1)`, and are unref'd, so an idle pool
  never keeps a process alive.
- Tasks are declared in one contract (`tasks({ … })` of `task<Signature, Progress>()`), each
  handler is a file of its own (`createTask(import.meta.url, declaration, run)`), and a runner
  maps them (`createThreads({ tasks }).map(declaration, lazy(() => import(…)))`), the shape the
  command line, MCP and email registries already use. Arguments, results and progress are typed
  from the contract.
- Arguments are transferred, or shared through a `SharedArrayBuffer` where the page is
  cross-origin isolated or the runtime is a server; results come back the same way.
- `signal` cancels a queued job and terminates a running one, replacing its worker.
- Results are `Result` values from `@sdxc/result`; a crashed worker is a failure, never a throw.
- On workerd, where there are no threads, `offload` calls the handler on the current thread, so
  callers write one code path and slicing does the sharing.

As built, the package refines this shape:

- A handler file passes its own `import.meta.url`, because a thread can load code only by URL and
  only the file knows its own; under a bundler each `lazy()` import is a chunk of its own, so a
  thread imports that handler alone. The runner imports each handler file once on the calling
  thread to read that URL, and the same `lazy()` import is what puts the file in a Worker bundle.
- The handler receives a `Thread` after its arguments, its line back to the thread that called
  it (the current one on workerd): `thread.progress(value)` reaches the caller's `Progress`, an
  async iterable that ends when the job settles, and `thread.transfer(...buffers)` moves buffers
  in the result back. Results are copied unless the job transfers them, because
  a job that returns a buffer its module caches between jobs would otherwise detach it.
- Threads hold the process open while they run a job and are unref'd while idle, so a script
  awaiting a job gets its result and then exits.
- A thread starts from a `data:` URL on Node and a `blob:` URL elsewhere, holding the whole job
  loop as source text, so no worker file has to sit beside a bundle; pages need
  `worker-src blob:` in their CSP. A Node thread retries a missing `.js` module as `.ts`, so jobs
  run from a checkout's TypeScript sources too.
- `#platform/worker` resolves `worker_threads` on Node and Bun, and the Web Worker API in
  browsers. An idle thread blocks in `Atomics.wait` and takes jobs with `receiveMessageOnPort`
  from a `MessageChannel`, which put Bun level with piscina and tinypool. Jobs are not
  pipelined: hiding one ~12 µs hop per job saves under 2 % of a burst, and a job sent to a busy
  thread could no longer be terminated when aborted. workerd gets an inline variant.
- Runners share one `Pool` unless given their own; it offers `size`, `threaded`, `sharedMemory`
  and `close()`, and `ThreadError` carries one of
  `aborted`, `crashed`, `failed` and `closed`.

### 3. The codecs, raster and pdf send heavy jobs to the pool on their own

The public APIs do not change for the codecs: `decode` and `encode` still return a
`DecodedImage` or `EncodedImage` whose readers, events and signals behave as ADR-226 describes.

- A codec decides per call: a job estimated at about 10 ms or more of CPU (decodes over about
  0.25 megapixels, every JPEG encode, every resize) runs on the pool; smaller ones run inline in
  slices. `{ thread: false }` forces inline, `{ thread: true }` forces the pool.
- Decoded bands still stream: the worker writes rows into a `SharedArrayBuffer` and posts how
  many are ready, so `bands()` and `progress` events work as they do inline.
- `@sdxc/raster` records drawing commands and rasterizes when the pixels are read. `toImage()`
  becomes `render()`, returning a promise of the `Image`, and runs the whole recording on the
  pool, because a single gradient fill is a 13–18 ms call a caller cannot split. This is a
  breaking change for raster, with a migration in its release note.
- `@sdxc/pdf` already does its image work inside `pdf.image()`; that work, and deflating large
  image streams, goes through the codecs and the pool. Layout stays inline, yielding between
  pages, at about 0.5 ms a page.

### 4. `@sdxc/image/resize` scales images with a filter that does not alias

Resizing ships as a subpath of `@sdxc/image` rather than its own package
([ADR-229](./ADR-229-image-transforms-as-image-subpaths.md)).

It resizes an `Image` or a `DecodedImage`:

```ts
import { resize } from "@sdxc/image/resize";

let thumb = resize(decoded, { width: 420, filter: "lanczos3", signal });
let image = await thumb.image(); // thumb is a DecodedImage: bands, events and signals apply
```

- Filters: `lanczos3` (default), `mitchell`, `box` and `bilinear`. The filter is separable and
  keeps only the window of source rows it needs, so resizing a streamed decode never holds the
  whole source.
- It runs in slices and on the pool like a codec.
- As built: `width` or `height` alone keeps the aspect ratio; with both, `fit` is `cover`
  (default, cropping the center by a fractional amount), `contain` or `fill`. An output the size
  of the source is a copy. The header's format is `"resize"`, and an abort also aborts the decode
  feeding it. Weights are 14-bit integers rounded on their running sum, so a 3000 → 1 reduction
  stays within one level of a float64 reference instead of drifting by eight.
- Measured on an Apple M5, Lanczos-3 runs level with pica's JavaScript path and ahead of jimp
  and image-js: a 1200 × 800 card photo to 420 px in 9 ms on Bun and 11 ms on Node, a
  4000 × 3000 poster to 2756 px in 143 and 204 ms. JavaScriptCore runs the same loops about 35%
  faster with float64 weight arrays, which slow V8 down twofold; both give identical bytes, so a
  `bun` `#platform` variant of the weight array type is a safe later gain.
- `@sdxc/raster` uses it for image fills drawn smaller than their source, and `@sdxc/pdf`
  offers `maxDpi` on `pdf.image()` to drop pixels the page cannot show.

### 5. Native browser decoding is opt-in

In browsers `ImageDecoder` and `createImageBitmap` decode far faster than JavaScript, but their
output differs between browsers. `decode(input, { native: true })` uses them where available
and falls back to the JavaScript codec elsewhere; the default stays the JavaScript codec, so
the same bytes give the same pixels on every runtime.

## Consequences

### Positive

- On Node and Bun a whole card, poster image or resize costs the request's thread about
  1–7 ms instead of 90–200 ms, and a 30-page invoice stays under a page's worth of blocking.
- Each runtime gets its fastest tool without callers choosing an entry point.
- Resized images stop aliasing, and posters shrink without losing print quality.

### Negative

- A new package, `@sdxc/threads`, to publish and maintain.
- Every `#platform` variant is a second implementation to keep equal; the shared test suite is
  what holds them together.
- `@sdxc/raster`'s `toImage()` becomes `render()`, a breaking change for every caller.
- A worker holds its own copy of fonts and modules: a few megabytes per worker.

### Neutral

- Cloudflare Workers behave as they do after ADR-226: no threads, sliced work, and the same
  CPU-time limit.
- Results are identical wherever a job runs; only where it runs changes.

## Implementation Plan

1. The platform layer in `@sdxc/png`, `@sdxc/pdf` and `@sdxc/image`, with the per-variant test
   suite and a check that TypeScript, Vitest, wrangler, Vite and the release build all resolve
   the conditions.
2. `@sdxc/threads`, with the job protocol, cancellation, transfer and `SharedArrayBuffer`
   bands, tested on Node, Bun, browsers and workerd.
3. The codecs on the pool, with blocking measured per workload before and after.
4. `@sdxc/image/resize`, then raster's recorded `render()` and pdf's `maxDpi`.
5. Native browser decoding.

### Progress

- [x] Release build publishes each package's `imports` map rewritten to `dist/`, and leaves
      `*.cases.ts` and `*.probe.ts` out of it
- [x] `test/platform-imports.test.ts` holds every `#platform/*` entry to the five conditions,
      existing targets and `node:`-free `browser` and `default` files
- [x] Resolution checked in TypeScript and tsgolint, the Vitest threads, workerd and browser
      pools, Bun, `Bun.build`, esbuild with wrangler's conditions, and the blog's Vite and
      wrangler build (`sdxc deploy --dry-run`)
- [x] Per-variant suite (`<name>.cases.ts` on Node, a Bun probe, workerd and Chromium) and
      [the guide](../guides/platform-variants.md)
- [x] `@sdxc/zip`: CRC-32 through `zlib.crc32` on Node and Bun
- [x] `@sdxc/font`: WOFF inflate and WOFF2 Brotli through `node:zlib` on Node and Bun
- [ ] `@sdxc/png`: CRC-32, and deflate and inflate through `node:zlib` streams
- [ ] `@sdxc/pdf`: the deflater, and coalesced writes in `inflateRows`
- [ ] `@sdxc/crypto`: sync hashes through `node:crypto`, scrypt in browsers
- [ ] `@sdxc/image`: the slicer's yield
- [x] Step 2: `@sdxc/threads`, tested on Node, Bun, Chromium and workerd
- [ ] Steps 3–5

## Alternatives Considered

### 1. Detect the runtime at call time and import its module dynamically

Bundlers still pull a dynamically imported `node:zlib` file into a Worker bundle, and every call
pays a check. Conditions decide once, when the code is resolved.

### 2. One public entry point per runtime (`@sdxc/png/bun`)

Every caller and guide would have to pick the right path, and a wrong pick on Workers fails at
upload. Conditions give everyone the same import.

### 3. Spawn a worker per job

A cold worker costs 7–10 ms, as much as the jobs worth sending. A warm pool costs under 0.5 ms.

### 4. Only slice, never use threads

Slicing keeps other requests moving but still spends the request's thread on every millisecond
of CPU. Where threads exist, they remove that cost.

### 5. Leave resizing to callers

Without it, raster's image fills alias and pdf embeds pixels a page cannot show, and every
caller would bring a different resizer.

## References

- [ADR-224: JPEG and WebP packages](./ADR-224-jpeg-and-webp-packages.md)
- [ADR-225: Image codec contract](./ADR-225-image-codec-contract.md)
- [ADR-226: Fast, sliced, streaming image codecs](./ADR-226-fast-sliced-streaming-image-codecs.md)
- [Node.js: Subpath imports](https://nodejs.org/api/packages.html#subpath-imports)
- [Node.js: `worker_threads`](https://nodejs.org/api/worker_threads.html)
