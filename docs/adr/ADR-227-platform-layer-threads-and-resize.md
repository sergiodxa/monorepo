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

As built for `@sdxc/jpeg`, the first codec on the pool:

- `ImageCodec.RunOptions.thread` is `boolean | Pool`. Unset, a decode of 0.25 megapixels or more
  and an encode of 0.1 megapixels or more go to the pool; `false` stays inline, `true` uses the
  shared pool, and a `Pool` uses that pool, so a server can give image work threads of its own
  and close them. Where `pool.threaded` is false (workerd), every job runs inline in slices.
- The default pool is `@sdxc/threads`' shared one, reached on the first job that may run on a
  thread; it starts no thread until a job goes to it, and its threads are unref'd while idle.
- `@sdxc/image/thread` holds the machinery every codec reuses. A codec wraps its own decoder in
  `threadedDecoder` and its encoder in `threadedEncoder`, and its task handler files call
  `serveDecode` and `serveEncode` around the same functions, which run unsliced on the thread.
- A decode reads the header on the calling thread with the codec's own header reader, so
  `info()`, the `header` event and the pause after the header behave as inline; the job goes to
  the pool only once a reader wants pixels. A small frame, a bad header or a frame over
  `maxPixels` runs inline over a replay of the bytes already read, so errors match.
- Each job talks over a `MessagePort` of its own, passed and transferred in the task's arguments:
  the thread asks for each input chunk as its decoder reads, so a download is read no faster than
  it decodes, and sends rows in batches every 2 ms of work, when it waits for input, and when its
  decoder awaits anything else. Input chunks are copied before transfer, because a default
  `ReadableStream`'s chunks may still belong to the caller.
- Rows cross as transferred buffers, which the calling thread copies into the image, on every
  runtime. A `SharedArrayBuffer` is not used: a view of shared memory is rejected by
  `CompressionStream`, `crypto.subtle`, transfer lists and a browser's `ImageData`, and Node's
  `Response` reads it wrong, so pixels a caller gets stay in an ordinary `ArrayBuffer`. The copy
  costs 0.04 ms for a 3 MB card and 0.4–0.8 ms for 24 MB, the same as copying out of shared
  memory, and needs no cross-origin isolation.
- An encode reads its source's bands on the calling thread and sends each, copied, to the thread,
  which writes the file's chunks back. A decode piped into an encode therefore still passes its
  rows through the calling thread; sending them from one job's thread to the other's is a
  follow-up.
- An encode or operation whose source is a decode or another operation asks for a thread only
  once the source's first band has arrived. A source starts when its bands are first read, so a
  consumer that took a thread first would hold it while its source queued behind it: as many
  concurrent `encode(resize(decode(bytes)))` chains as the pool has threads filled every thread
  with a waiting consumer and never settled. Waiting for the first band means every job on a
  thread reads from a source already running on a thread or inline, so chains of any depth and
  number settle; a source that holds its first rows until it ends (a progressive JPEG, an
  interlaced PNG) runs before its consumer instead of beside it.
- A thread imports a handler by its file's URL. A handler that a bundler folded into the caller's
  own file (a single-file `bun build` or esbuild bundle, CommonJS output) has the caller's URL,
  and the codec runs inline rather than have a thread import the whole application. A handler a
  thread cannot import (`failed` before the handler ran) also runs inline, and the codec stops
  trying. A split bundle keeps each handler in a chunk of its own, which the entry-point test
  checks; a bundled application test runs `bun build` for Bun and Node, split and single-file.
- Failures keep their `ImageError` format, code and message across the thread. A crashed thread
  fails the readers with `"corrupt"` and the `ThreadError` as `cause`; a closed pool fails them
  with `"aborted"`. The pool replaces the thread either way.
- Node threads load a checkout's TypeScript by stripping types, so `@sdxc/image` and `@sdxc/jpeg`
  hold no parameter properties or `const enum`.

Measured on an Apple M5, bundled with `bun build --splitting`, inline and threaded runs
alternating, median milliseconds with the worst run in parentheses for the block:

| Job (Bun 1.4.5 / Node 26.15.0)       | Wall inline | Wall threaded | Longest block inline | Longest block threaded |
| ------------------------------------ | ----------- | ------------- | -------------------- | ---------------------- |
| decode card 1200 × 630               | 5.0 / 7.6   | 5.8 / 7.6     | 3.7 / 5.3            | 0.1 / 0.4              |
| decode photo 2400 × 1029             | 15.8 / 31.0 | 16.6 / 24.6   | 3.3 / 7.5            | 0.2 / 0.6              |
| encode card, q85                     | 8.0 / 15.6  | 7.9 / 14.3    | 3.6 / 5.9            | 0.1 / 0.5              |
| encode photo, q85                    | 26.2 / 51.7 | 26.1 / 40.0   | 3.5 / 6.2            | 0.4 / 0.7              |
| 10 photo decodes at once, total wall | 186 / 275   | 78 / 105      |                      |                        |
| p95 of a trivial request during them | 67.8 / 127  | 2.6 / 1.9     |                      |                        |

- The longest block on the calling thread stays under 1 ms at the median. Its worst runs reach
  2–9 ms, which are garbage collections that happen inline too.
- Wall time matches inline on Node and is up to 0.8 ms longer on Bun for a decode, where the same
  decoder runs about 10% slower on a worker thread than on the main one. Encodes are as fast or
  faster, since a thread runs them unsliced.
- Ten concurrent photo decodes finish 2.4–2.6× sooner on four threads, and a request served
  meanwhile waits 2 ms at p95 instead of 68–127 ms.
- The hop costs a fixed 0.1–0.3 ms, so the cut sits where that is a tenth of the work or less:
  about 2 ms of decoding (0.25 megapixels) and 1.5 ms of encoding (0.1 megapixels), well below
  the 10 ms estimated above.
- For PNG, WebP, raster and pdf: a codec adds a task contract, one handler file per task, a
  header reader for its decode, and wraps its decoder and encoder; `@sdxc/png`'s decoder needs a
  header reader over IHDR, and its `#platform` deflate runs unchanged on the thread. Raster's
  `render()` and pdf's image work need tasks of their own, which `@sdxc/image/thread` does not
  cover yet.

As built for `@sdxc/webp`, the second codec on the pool:

- The cuts are lower than JPEG's, because WebP does more work per pixel: a decode of 0.1
  megapixels or more (about 1.7 ms, lossy or lossless) and an encode of 32 768 pixels or more
  (about 1 ms at effort 0, 3 ms at the default effort 4) go to the pool.
- The header reader parses RIFF and the first chunk with the same `VP8 ` frame tag, `VP8L`
  header and `VP8X` canvas readers the decoder uses, waiting for the `ICCP` chunk a `VP8X`
  declares. An extended file whose declared Exif or XMP has not arrived with the header, as
  when a stream stores them after the image, decodes inline, where the decoder adds them to the
  header once the file ends.
- The encoder reads the whole image before encoding, so a thread gets every band before it
  starts, and sends the file back in one chunk.

Measured the same way, median milliseconds with the worst run in parentheses for the block:

| Job (Bun 1.4.5 / Node 26.15.0)       | Wall inline | Wall threaded | Longest block inline  | Longest block threaded |
| ------------------------------------ | ----------- | ------------- | --------------------- | ---------------------- |
| decode card 1200 × 630, lossy        | 15.1 / 13.1 | 12.8 / 13.1   | 8.5 (16) / 7.1 (15)   | 1.2 (17) / 0.5 (1.1)   |
| decode photo 2400 × 1029, lossy      | 69.1 / 62.0 | 74.2 / 60.9   | 16.1 (19) / 12.7 (17) | 3.6 (14) / 0.8 (1.0)   |
| decode card, lossless                | 12.0 / 13.8 | 11.9 / 12.4   | 3.3 (7.0) / 3.1 (7.9) | 1.2 (6.2) / 0.5 (1.9)  |
| encode card, q80 effort 0            | 26.8 / 26.2 | 25.6 / 27.5   | 11.3 (16) / 10.4 (16) | 0.3 (1.4) / 0.5 (0.8)  |
| encode card, q80                     | 77.5 / 93.3 | 78.2 / 90.6   | 6.4 (9.3) / 8.8 (13)  | 0.2 (0.7) / 0.5 (0.7)  |
| encode card, lossless                | 189 / 297   | 216 / 293     | 67 (69) / 88 (99)     | 1.5 (5.4) / 0.6 (13)   |
| encode photo, q80                    | 477 / 589   | 432 / 501     | 48 (70) / 48 (71)     | 0.9 (6.4) / 7.9 (8.9)  |
| 10 photo decodes at once, total wall | 684 / 602   | 247 / 239     |                       |                        |
| p95 of a trivial request during them | 84 / 68     | 6.3 / 1.7     |                       |                        |
| 10 card encodes at once, total wall  | 742 / 1083  | 305 / 373     |                       |                        |
| p95 of a trivial request during them | 60 / 111    | 3.7 / 1.5     |                       |                        |

- Inline, the lossless encoder and the lossy encoder's whole-image steps block for 48–99 ms
  between yields, well past the 8 ms budget; on a thread the calling thread stays under 1 ms at
  the median, which makes the pool the default for nearly every encode.
- Ten concurrent jobs finish 2.4–2.9× sooner on the shared pool, and a request served meanwhile
  waits 1.5–6 ms at p95 instead of 60–111 ms.

As built for `@sdxc/pdf`:

- `new PDF({ thread })` takes the codecs' `boolean | Pool`. It sits on the document rather than
  on `pdf.image()`, because image work also runs in `bytes()` and `stream()`, where a `maxDpi`
  downscale happens and no per-call options exist. Unset, an image of 0.25 megapixels or more
  goes to the pool.
- One task, `pdf.image`, runs an image's whole preparation on one thread: sniffing, the PNG
  re-inflate and alpha split, decoding, resizing, splitting pixels into color and alpha planes,
  and deflating them. A file's pixels never come back to the calling thread, and the samples
  return as transferred buffers. The calling thread runs the same function inline, forwarding
  `thread` to the codecs it calls, so the bytes match wherever the work ran.
- On the thread every codec runs with `thread: false` and no budget, so a pool never starts a
  pool. A `DecodedImage` decodes where its own codec chose, then its pixels are copied over.
- `maxDpi` on `pdf.image()` caps pixels per inch at the largest box any page draws the image in.
  Pages record each box's points per pixel; `bytes()` scales the oversized images together,
  from the original file or pixels, and caches the result per size. The full-size samples stay
  as the fallback, so a downscale that fails, or a crash, still writes the file.
- A crashed thread fails `pdf.image()` with `invalid-image` and the `ThreadError` as `cause`; a
  closed pool or the new `signal` option fails it with `aborted`. A thread that cannot load the
  handler sends this and every later image inline.
- Layout and page content stay inline, yielding between pages.

Measured on an Apple M5 under a load average of about 20 from other work, bundled with
`bun build --splitting`, inline and threaded runs alternating, median milliseconds; the block
is the longest a 1 ms interval fired late, and CPU is the calling thread's own time:

| Job (Bun 1.4.5 / Node 26.15.0)       | Wall inline | Wall threaded | Block inline | Block threaded | CPU inline | CPU threaded |
| ------------------------------------ | ----------- | ------------- | ------------ | -------------- | ---------- | ------------ |
| 30-page invoice                      | 19 / 26     | 20 / 28       | 6.0 / 5.6    | 5.9 / 5.7      | 17 / 23    | 18 / 24      |
| poster, 3000 × 2000 PNG              | 235 / 359   | 241 / 401     | 1.0 / 1.9    | 1.4 / 1.4      | 22 / 39    | 5.7 / 7.9    |
| poster, JPEG + PNG + WebP            | 303 / 506   | 268 / 394     | 12.4 / 17.6  | 1.7 / 1.5      | 110 / 173  | 6.6 / 9.6    |
| 10 of those posters at once, wall    | 1365 / 2146 | 1129 / 1937   |              |                |            |              |
| p95 of a trivial request during them | 56 / 61     | 0.7 / 0.5     |              |                |            |              |

- The invoice has one 240 × 80 logo, under the threshold, so it runs inline either way and its
  block is the same: none of its work is image work.
- A PNG with alpha was already cheap for the calling thread, since zlib runs on libuv's pool and
  the split is sliced; a thread cuts its CPU there to a quarter. The WebP's decode and JPEG
  re-encode are what threads take off it.
- Ten posters at once finish only 10–20% sooner: their deflating runs on libuv's four threads
  either way. A request served meanwhile waits under 1 ms at p95 instead of about 60 ms.

As built for `@sdxc/raster`:

- Every drawing call appends to one `Float64Array`: an op code, the command's estimated cost in
  nanoseconds, then its operands, which are coordinates, a paint's numbers (a tag, then a
  colour, a gradient's geometry and stops, or an image's index and transform), a path's
  flattened edges, or a text line's glyph slots and origins. Float64 keeps every bit the caller
  passed. A job is three typed arrays and a list of images, so it crosses to a thread in a few
  buffer copies, with no object per command to clone.
- The calling thread and a thread run the same replay over the same job, so their pixels are
  identical by construction. The whole pixel suite runs a second time with every render forced
  onto a thread, and a shared suite compares both byte for byte on Node, Bun and Chromium.
- Text is laid out on the calling thread as it is recorded, so `text()` and `measureText()`
  still return metrics synchronously for layout code. A line records its glyph ids and pen
  positions. Fonts never cross: `Font` keeps its file private, and a variable instance or a
  collection member cannot be rebuilt from the file alone. The canvas ships each glyph's outline
  in font units instead, packed once per font and glyph in a `WeakMap` every canvas shares, and
  the thread scales and flattens it with `Font.path`'s arithmetic. A thread imports no font
  parser and parses nothing, on its first render or any later one; a card's outlines are a few
  tens of kilobytes copied with the job.
- An image an image pattern names is registered once per canvas. A threaded render copies its
  pixels once and transfers the copy, so the caller's `Image` stays usable for later renders;
  the thread builds the minification halvings per render. Inline, the caller's own objects are
  sampled and their halvings cached per object, as before. Both read pixels when `render()`
  runs, not when a fill is recorded.
- The result's `data` is allocated by whichever thread replayed and, from a thread,
  transferred back, so it is always an ordinary `ArrayBuffer`, never shared memory.
- `thread` follows the codecs. Unset, a render goes to the pool when its estimate reaches 2 ms:
  per pixel by paint (0.3 ns copying an opaque colour to 5 ns sampling an image), coverage per
  pixel of a path's box, 40 ns an edge, 25 µs a glyph, a layer's allocation and composite, an
  image's halvings, and 3.5 ns a pixel to allocate and quantise the canvas. Calibrated on Bun,
  estimates land within 2× of measured times. A 1200 × 630 canvas alone is 2.6 ms, so every
  card goes to the pool, while icons and QR-sized canvases stay inline.
- Inline, the replay yields through `@sdxc/image`'s slicer between commands and between 64-row
  bands of quantising, counting estimated nanoseconds where workerd's clock stands still. A
  single command still runs whole.
- Raster keeps its own small offloading in `render.ts` rather than `@sdxc/image/thread`'s
  `Offloader`, since a render is one call with no port to stream over. It keeps the same rules: a
  handler file a single-file bundle folded into the caller's, or one a thread cannot load, sends
  renders inline. The handler answers what its replay threw as a value, so a `failed` task means
  only that the file did not load.
- Failures are `ImageError`s of format `"raster"`: `aborted` for the signal or a closed pool,
  `corrupt` for a crashed thread (the `ThreadError` as `cause`) or a replay that threw.
- A task handler that draws already runs on a thread, so it passes `thread: false`; raster does
  not detect that it runs on a worker.

Measured on an Apple M5 under a load average of 15–30 from other work, bundled with
`bun build --splitting`, inline and threaded runs alternating, median milliseconds with the
worst run in parentheses for the block. A card fetches a 1200 × 800 JPEG from a local server,
decodes it, and draws a linear and a radial gradient, the photo in a rounded slot, a three-line
title in a CFF serif and a byline in a TrueType sans; inline decodes and renders with
`thread: false`, threaded leaves both unset:

| Job (Bun 1.4.5 / Node 26.15.0)       | Inline      | Threaded    |
| ------------------------------------ | ----------- | ----------- |
| one card, wall                       | 33.0 / 34.3 | 35.0 / 33.8 |
| one card, longest block              | 16.9 / 14.2 | 1.7 / 2.0   |
| one card, worst block of 15 runs     | 45.8 / 18.3 | 3.8 / 3.1   |
| 10 cards at once, total wall         | 298 / 293   | 115 / 125   |
| p95 of a trivial request during them | 69 / 114    | 0.5 / 6.6   |

- The calling thread's longest block falls from one gradient fill's 14–17 ms to about 2 ms,
  most of it recording the text and copying the photo for the thread.
- Ten cards at once finish 2.3–2.6× sooner on four threads, and a request served meanwhile
  waits 0.5–7 ms at p95 instead of 69–114 ms.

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
- [x] `@sdxc/png`: CRC-32, and deflate and inflate through `node:zlib` streams (a `bun` variant
      inflates through `DecompressionStream`)
- [x] `@sdxc/pdf`: the deflater, and coalesced writes in `inflateRows`
- [x] `@sdxc/crypto`: scrypt in browsers
- [x] `@sdxc/crypto`: sync hashes through `node:crypto` on Node, Bun and workerd
      (`nodejs_compat`); browsers keep JavaScript
- [x] `@sdxc/image`: the slicer's yield (`scheduler.yield`, `setImmediate` on servers)
- [x] Step 2: `@sdxc/threads`, tested on Node, Bun, Chromium and workerd
- [x] Step 3: the shared machinery in `@sdxc/image/thread`, with `@sdxc/jpeg` decoding and
      encoding on it, tested on Node, Bun, Chromium and workerd, and in bundles
- [x] Step 3: pdf's image work on the pool, with `maxDpi` from step 4, tested on Node, Bun,
      Chromium and workerd, and in bundles
- [x] Step 3: raster's recorded `render()`, tested on Node, Bun, Chromium and workerd, and in
      bundles
- [x] Step 3: `@sdxc/png` and `@sdxc/webp` on the pool, with every inline WebP encode step
      yielding within the budget
- [x] Step 4: `@sdxc/image/resize`, and `resize`, `blur`, `sharpen` and `quantize` on the pool
- [x] Step 3: a decode piped into an encode without passing through the calling thread, as
      `@sdxc/image/transcode` ([ADR-232](./ADR-232-transcode-on-one-thread.md)), since a
      `DecodedImage` can still be read after an encode starts
- [ ] Step 5: native browser decoding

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
