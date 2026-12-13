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

- `decode` and `encode` take `ImageCodec.RunOptions`, `{ signal?: AbortSignal; budget?: number }`.
  `budget` is milliseconds of work between yields, default 8.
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

### 3. `decode` and `encode` return a body, like `Response`

Decoding and encoding return an object at once, the way `new Response(body)` does, and the
caller awaits only the reader it wants. Every reader can be called any number of times, in
any order, like `Blob`'s.

```ts
interface ImageCodec<EncodeOptions = never, Decoded extends Image = Image> {
	readonly format: string;
	readonly mimeType: string;
	readonly extensions: ReadonlyArray<string>;
	sniff(bytes: Uint8Array): boolean;
	probe(bytes: Uint8Array): Result<ImageInfo, ImageError>;
	decode(
		input: Uint8Array | ReadableStream<Uint8Array>,
		options?: ImageCodec.RunOptions,
	): DecodedImage<Decoded>;
	encode?(
		input: Image | DecodedImage,
		options?: EncodeOptions & ImageCodec.RunOptions,
	): EncodedImage;
}

interface DecodedImage<Decoded extends Image = Image> {
	/** The header's facts, as soon as the header has arrived. */
	info(): Promise<Result<ImageInfo, ImageError>>;
	/** Rows from the top as they decode; every call replays from the first row. */
	bands(): ReadableStream<ImageBand>;
	/** Every pixel, once the last row has decoded. */
	image(): Promise<Result<Decoded, ImageError>>;
}

interface EncodedImage {
	/** The file's bytes as the encoder writes them; every call replays from the first byte. */
	stream(): ReadableStream<Uint8Array>;
	bytes(): Promise<Result<Uint8Array, ImageError>>;
}

interface ImageBand {
	/** The band's first row in the image. */
	y: number;
	width: number;
	height: number;
	/** `width * height * 4` bytes, laid out like `Image.data`. */
	data: Uint8ClampedArray;
}
```

```ts
let photo = await jpeg.decode(bytes).image(); // Result<JPEG.Image>
let size = await jpeg.decode(response.body).info(); // reads the header only
let card = await jpeg.encode(image, { quality: 86 }).bytes(); // Result<Uint8Array>
return new Response(jpeg.encode(image).stream(), { headers });
```

- **One verb per operation.** Bytes and streams go to the same `decode`, and the result is
  read whole or in bands. There are no separate stream methods to learn or to check for.
- **Work starts when a reader is first called** and runs once, however many readers follow.
  A decode whose caller reads only `info()` pauses after the header, holding the input
  unread, and a later `image()` or `bands()` resumes it, so a caller can check the size before
  deciding to decode. Aborting the signal releases the input:

  ```ts
  let decoded = jpeg.decode(request.body, { signal });
  let info = await decoded.info();
  if (isFailure(info) || info.data.width > 4000) return tooLarge(); // abort to release the body
  let image = await decoded.image(); // resumes after the header
  ```

- **The decoder writes into one full-size buffer** and `bands()` yields views of the rows as
  they finish, so reading whole or in bands costs no copy, and every reader replays. The
  encoder keeps its output the same way. A decode therefore always holds the whole image;
  that is the price of readers that never run out.
- **A format that produces rows only at the end** still streams: interlaced PNG, progressive
  JPEG and lossless WebP release their bands when the last row is done. Optimized-Huffman and
  progressive JPEG encoders read every pixel before writing.
- **`encode` takes a `DecodedImage`** as well as an `Image`, so transcoding starts encoding
  rows while the source is still decoding, where both formats allow it.
- **Errors arrive through the reader.** `info()` and `image()` resolve to the `ImageError`,
  `bands()` and `stream()` error with it. A failure before the header reaches every reader.
- **`Images.decode(input, options)`** returns a `DecodedImage` too: it reads enough of the
  input to sniff it, then hands the codec a stream that replays those bytes first.
- `@sdxc/image` exports `decoded(image)`, which wraps an `Image` already in memory as a
  `DecodedImage`, for a codec without streaming rows and for tests.

### 4. Every asynchronous step can be aborted

`decode`, `encode` and `Images.decode` take `signal` in their options, like `fetch`; the
readers take none.

- Aborting stops the work at its next unit, or at once while it waits for bytes. `info()` and
  `image()` resolve to an `ImageError` with code `"aborted"` and the signal's reason as
  `cause`; `bands()` and `stream()` error with it.
- Aborting cancels what the work was reading: the input stream of `decode`, and the decode
  feeding an `encode`.
- `sniff` and `probe` are synchronous and take no signal.

## Consequences

### Positive

- A page or Worker stays responsive while an image decodes, and a caller can cancel the work.
- `decode(response.body).info()` sizes a remote or stored image from its first bytes, and the
  same object goes on to decode it when the size is acceptable.
- Decoding overlaps the download, and baseline JPEG and PNG encode without holding the whole
  file.
- Each package says how it compares with the alternatives, with numbers anyone can rerun.

### Negative

- Every codec's core becomes a resumable loop, which is more state to keep correct than one
  function that runs to the end.
- Yielding costs a little throughput; the default budget keeps that within a few percent.
- `ImageError` gains an `"aborted"` code, and `decode` and `encode` return readers: breaking
  changes to `@sdxc/image`, `@sdxc/png`, `@sdxc/jpeg` and `@sdxc/webp`, and to every caller.
- Reading the whole image takes a reader call after `decode`, one more step than a function
  that returns the pixels.
- Each format package gains benchmark-only `devDependencies`.

### Neutral

- Moving work to a Web Worker or a `worker_threads` worker stays the caller's choice, since
  workerd has neither; an `Image` transfers to one without copying through its buffer.

## Implementation Plan

1. **`@sdxc/image`**: `DecodedImage`, `EncodedImage`, `ImageBand`, `ImageCodec.RunOptions`, the
   `"aborted"` code, `createSlicer`, `decoded`, and `Images.decode` returning a `DecodedImage`.
2. **Each codec, in parallel**: the benchmark first, then optimization until it leads its
   table, then the resumable core behind the new `decode` and `encode`. One commit per step.
3. **Every caller** of `png`, `jpeg` and `webp` moves to the readers, one commit per workspace.
4. **README numbers** for each package, and a note on slicing and streaming in the social
   cards guide.

## Alternatives Considered

### 1. Run the codecs in a Web Worker

**Rejected because**: workerd has no Web Workers, and the codecs must run in a Worker. A
browser caller can still put a sliced codec in a worker of its own.

### 2. A synchronous API beside the asynchronous one

**Rejected because**: PNG decompresses through the platform's `DecompressionStream`, which is
asynchronous, so a synchronous PNG would need a slower JavaScript inflater and the formats
would not share it. A synchronous decode also blocks the thread, which this decision exists
to avoid. `budget: Infinity` gives the run-to-the-end behavior.

### 3. Separate stream methods (`decodeStream`, `encodeStream`, `probeStream`)

**Rejected because**: each operation would exist twice, every consumer would check which
methods a codec has, and the readers give both forms from one call.

### 4. Streams in the main entry and whole buffers under `/promises`, like `fs/promises`

**Rejected because**: with readers, the whole-buffer form is one call on the same object
(`decode(bytes).image()`), so a second entry would repeat the API without saving a step.

### 5. Leave the speed to WebAssembly

**Rejected because**: ADR-224 chose pure TypeScript for cold start and portability, and that
reason holds.

## References

- [ADR-224: `@sdxc/jpeg` and `@sdxc/webp`](./ADR-224-jpeg-and-webp-packages.md)
- [ADR-225: `@sdxc/image`](./ADR-225-image-codec-contract.md)
- [WICG: `scheduler.yield()`](https://wicg.github.io/scheduling-apis/)
