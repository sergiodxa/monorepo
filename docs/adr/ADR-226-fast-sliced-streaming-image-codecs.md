# ADR-226: Image Codecs Are the Fastest in JavaScript, Run in Time Slices, and Stream

## Status

**Proposed** - 2026-12-13

## Background

`@sdxc/png`, `@sdxc/jpeg` and `@sdxc/webp` ([ADR-224](./ADR-224-jpeg-and-webp-packages.md),
[ADR-225](./ADR-225-image-codec-contract.md)) are correct, but only PNG's compression is
native. JPEG and WebP decode on the JavaScript thread from the first byte to the last: their
`async` functions never await, so a 2400 × 1029 WebP holds the thread for about 70 ms. In a
browser that freezes the page. In a Worker it keeps every other request on the isolate from
running its I/O callbacks. The API also takes and returns whole buffers, so a caller has to
download a whole image to learn its size.

A JavaScript codec will not match libjpeg-turbo or libwebp, and ADR-224 rules out WebAssembly.
It can still be the fastest JavaScript codec for its format, and it can share the thread.

## Decision

### 1. Each codec is the fastest pure-JavaScript codec for its format

Each format package carries a benchmark against the fastest maintained pure-JavaScript
implementations of its format, run on the same files in the same runtime:

| Package      | Compared against                                                         |
| ------------ | ------------------------------------------------------------------------ |
| `@sdxc/jpeg` | decode: `pdfjs-dist`'s `JpegImage`, `jpeg-js`; encode: `jpeg-js`         |
| `@sdxc/png`  | `fast-png`, `upng-js`, `pngjs`                                           |
| `@sdxc/webp` | the fastest pure-JavaScript decoder that exists, or libwebp's own timing |

- The benchmarks live in each package as `bench/*.bench.ts`, run with `vp test bench`, with the
  other libraries as `devDependencies` of that package only. Results go in the package README
  with the machine and runtime that produced them.
- A codec ships a change that makes it slower than any library in its table only with a
  reason in the commit body.
- The usual techniques apply: preallocated typed arrays, no allocation inside a per-block or
  per-pixel loop, lookup tables for Huffman decoding, integer transforms, color conversion
  fused with upsampling, writing four bytes per pixel at once, and hot loops kept small and
  monomorphic. Accuracy stays as tested today (exact where it is exact now, ±2 for lossy).

### 2. Decoding and encoding run in time slices

Every codec's work is a loop over units the format already has: a group of PNG rows, a row of
JPEG MCUs, a row of VP8 macroblocks, a block of VP8L pixels. After each unit the codec asks a
**slicer** from `@sdxc/image` whether its time budget is spent. If it is, the codec yields to
the event loop and continues afterwards.

```ts
let image = await jpeg.decode(bytes, { signal }); // yields every ~8 ms of work
```

- `decode`, `encode` and the stream methods take `{ signal?: AbortSignal; budget?: number }`.
  `budget` is milliseconds of work between yields, default 8. An aborted signal stops the work
  at the next unit and resolves to an `ImageError` with code `"aborted"`.
- The slicer is one small object every codec shares:

  ```ts
  interface Slicer {
  	/** Called after each unit with the pixels it covered; cheap enough for every MCU row. */
  	due(pixels: number): boolean;
  	/** Yields to the event loop; a failure with code `"aborted"` once the signal aborts. */
  	yield(): Promise<Result<void, ImageError>>;
  }

  let slicer = createSlicer("jpeg", options);
  if (slicer.due(width * 16)) {
  	let resumed = await slicer.yield();
  	if (isFailure(resumed)) return resumed;
  }
  ```

- `due` compares the clock with the budget. workerd freezes `performance.now()` while code
  runs, so the clock cannot measure a slice there. `due` therefore also counts pixels and
  turns true after a pixel count matching the budget at the codec's measured speed.
- The slicer yields with `scheduler.yield()` where it exists, and otherwise with a
  `MessageChannel` message, which no runtime clamps the way browsers clamp nested
  `setTimeout`.
- Slicing does not reduce the total CPU time, which still counts against a Worker's CPU limit.
  It lets other work run in between: a page keeps responding, and a Worker's other requests
  keep moving.
- `sniff` and `probe` stay synchronous. They read a header and finish in microseconds.

### 3. Every codec streams

The contract gains three optional methods beside the whole-buffer ones:

```ts
interface ImageBand {
	/** The band's first row in the image. */
	y: number;
	width: number;
	height: number;
	/** `width * height * 4` bytes, laid out like `Image.data`. */
	data: Uint8ClampedArray;
}

interface ImageStream {
	info: ImageInfo;
	bands: ReadableStream<ImageBand>;
}

interface ImageCodec<EncodeOptions> {
	/** Reads the header from the stream, then cancels it. */
	probeStream?(input: ReadableStream<Uint8Array>): Promise<Result<ImageInfo, ImageError>>;
	/** The header, then bands of rows from the top as the bytes arrive. */
	decodeStream?(
		input: ReadableStream<Uint8Array>,
		options?: ImageCodec.RunOptions,
	): Promise<Result<ImageStream, ImageError>>;
	/** The file's bytes as the encoder writes them. */
	encodeStream?(
		input: Image | ImageStream,
		options?: EncodeOptions & ImageCodec.RunOptions,
	): ReadableStream<Uint8Array>;
}
```

- `Images` gains `probeStream` and `decodeStream`, which read enough of the stream to sniff it,
  then hand the codec a stream that replays those bytes first.
- `@sdxc/image` exports `collect(stream)`, which assembles an `ImageStream` into an `Image`.
- The whole-buffer methods are the stream methods fed with one chunk, so there is one
  implementation of each codec.
- A format that cannot produce rows before its last byte still streams, but buffers inside:
  interlaced PNG, progressive JPEG and lossless WebP emit their bands at the end. Encoders do
  the same where the format needs every pixel first: optimized-Huffman and progressive JPEG.
  Baseline JPEG and PNG encode band by band from an `ImageStream`.
- A decoding error after the header errors the `bands` stream with the `ImageError`.

## Consequences

### Positive

- A page or Worker stays responsive while an image decodes, and a caller can cancel the work.
- `probeStream(response.body)` sizes a remote or stored image from its first bytes.
- Decoding overlaps the download, and baseline JPEG and PNG encode without holding the whole
  file.
- Each package says how it compares with the alternatives, with numbers anyone can rerun.

### Negative

- Every codec's core becomes a resumable loop, which is more state to keep correct than one
  function that runs to the end.
- Yielding costs a little throughput; the default budget keeps that within a few percent.
- `ImageError` gains an `"aborted"` code, a change to the published contract.
- Each format package gains benchmark-only `devDependencies`.

### Neutral

- Moving work to a Web Worker or a `worker_threads` worker stays the caller's choice, since
  workerd has neither; an `Image` transfers to one without copying through its buffer.

## Implementation Plan

1. **`@sdxc/image`**: `ImageBand`, `ImageStream`, `ImageCodec.RunOptions`, the `"aborted"` code,
   `createSlicer`, `collect`, and `Images.probeStream` and `decodeStream`.
2. **Each codec, in parallel**: the benchmark first, then the resumable core with slicing, the
   stream methods, and optimization until it leads its table. One commit per step.
3. **README numbers** for each package, and a note on slicing and streaming in the social
   cards guide.

## Alternatives Considered

### 1. Run the codecs in a Web Worker

**Rejected because**: workerd has no Web Workers, and the codecs must run in a Worker. A
browser caller can still put a sliced codec in a worker of its own.

### 2. A separate synchronous and asynchronous API

**Rejected because**: two entry points per operation double what a consumer learns, and
`budget: Infinity` already gives the run-to-the-end behavior.

### 3. Leave the speed to WebAssembly

**Rejected because**: ADR-224 chose pure TypeScript for cold start and portability, and that
reason holds.

## References

- [ADR-224: `@sdxc/jpeg` and `@sdxc/webp`](./ADR-224-jpeg-and-webp-packages.md)
- [ADR-225: `@sdxc/image`](./ADR-225-image-codec-contract.md)
- [WICG: `scheduler.yield()`](https://wicg.github.io/scheduling-apis/)
