# ADR-232: A Transcode Runs Decode, Operations and Encode on One Thread

## Status

**Accepted** - 2026-12-14

## Background

[ADR-227](./ADR-227-platform-layer-threads-and-resize.md) put each codec and each heavy image
operation on `@sdxc/threads`' pool, one job per call. The most common server pipeline chains
them: a user uploads a photo, the server decodes it, applies its orientation, resizes it and
writes a WebP.

```ts
let file = webp.encode(resize(orient(jpeg.decode(request.body)), { width: 1600 }), {
	quality: 80,
});
```

Each call decides on its own and offloads on its own, so the chain makes one thread round trip
per step, and every hop moves full RGBA through the calling thread: the decode's rows come back,
are copied into its image, then are copied again to the resize's thread, and the resize's rows
again to the encoder's. A 12-megapixel photo moves about 48 MB across threads three times to
produce a file of a few hundred kilobytes, and the calling thread spends that copying and the
message handling of three jobs. ADR-227 left this open as "a decode piped into an encode without
passing through the calling thread".

A `DecodedImage` cannot simply be routed from one thread to another, because the caller still
holds it and may read its pixels after an encode started. A call that owns the whole pipeline
can.

## Decision

### 1. `transcode` in `@sdxc/image/transcode`

```ts
import { transcode } from "@sdxc/image/transcode";
import { jpeg } from "@sdxc/jpeg";
import { webp } from "@sdxc/webp";

let file = transcode(request.body, {
	from: jpeg,
	to: webp,
	operations: [["orient"], ["resize", { width: 1600 }]],
	encode: { quality: 80 },
	signal: request.signal,
});
return new Response(file.stream(), { headers: { "content-type": webp.mimeType } });
```

```ts
function transcode<EncodeOptions>(
	input: DecodedImage.Input,
	options: TranscodeOptions<EncodeOptions>,
): EncodedImage;

interface TranscodeOptions<EncodeOptions> extends ImageCodec.RunOptions {
	from: AnyImageCodec | Images;
	to: ImageCodec<EncodeOptions, Image>;
	encode?: EncodeOptions;
	operations?: ReadonlyArray<Transcode.Operation>;
}
```

- It is a subpath of `@sdxc/image`, beside `resize` and `transform`
  ([ADR-229](./ADR-229-image-transforms-as-image-subpaths.md)), because it composes the
  package's own contract and operations and needs no format code of its own. No new package.
- It returns an `EncodedImage`, so `bytes()`, `stream()`, `blob()`, events, disposal and
  `Result` failures behave as any encode's.
- Its output is, byte for byte, what the chained calls produce:
  `to.encode(opN(…op1(from.decode(input))), encode)`. Both places run that chain; a test holds
  them equal for every pair of PNG, JPEG and WebP, with and without operations, from bytes and
  from a stream.

### 2. Codecs are passed as objects, and carry the modules a thread loads

`from` and `to` are codec objects (or, for `from`, an `Images` registry that sniffs the input),
so a bundle holds only the formats a caller names. A codec's root exports only its object
([ADR-230](./ADR-230-codec-functions-are-subpath-exports.md)), and the object is how the
transcode reaches the code a thread must import:

```ts
interface ImageCodec {
	readonly modules?: {
		decode(): Promise<{ default: { readonly url: string }; decode: ImageCodec["decode"] }>;
		encode?(): Promise<{ default: { readonly url: string }; encode: … }>;
	};
}
```

- The modules are the codec's existing `decode.task.ts` and `encode.task.ts`, which also
  re-export the public `decode` and `encode`. They already sit in chunks of their own under a
  splitting bundler, and their default export is the task handler that names their URL.
- The calling thread loads them, as `Offloader` loads a handler, and sends their URLs; the
  thread imports them by URL and runs the public functions with `thread: false`. The pixels on
  a thread therefore come from the same code as inline, and the bytes match by construction.
- `modules` is optional: a codec without it, or a registry whose sniffed codec lacks it,
  transcodes as the chained calls on the calling thread, each step offloading on its own.

### 3. Operations are data

An operation is a tuple naming an `@sdxc/image` operation and its arguments after the source,
so a list of them crosses `postMessage` as is:

```ts
type Operation =
	| ["orient"]
	| ["resize", ResizeOptions]
	| ["crop", CropOptions]
	| ["rotate", number]
	| ["sharpen", SharpenOptions?]
	| ["quantize", QuantizeOptions?]
	| ["duotone", Color, Color];
// … every operation of @sdxc/image/transform with plain arguments, without the run options
```

- The call is the public function itself, `name(source, ...arguments, runOptions)`, so an
  operation's output and errors match calling it.
- Each name loads its module through a dynamic `import()`, so a splitting bundler keeps every
  operation in its own chunk and a thread loads only the ones a job names. Under a single-file
  bundle (Cloudflare Workers) they are all in the file, a few tens of kilobytes.
- An unknown name fails the readers with `"unsupported"`, format `"transcode"`.

### 4. `thread` decides where the whole pipeline runs

- `false` runs the chain on the calling thread, every step with `thread: false`, in slices.
- `true` sends the pipeline to the shared pool, and a `Pool` to that pool.
- Unset, the calling thread reads the input's header with the source codec's `probe` and sends
  the pipeline to the pool when the source, or the largest size an operation asks for, holds
  65 536 pixels or more: the job crosses as compressed bytes in and out, so its fixed cost is
  the 0.1–0.3 ms hop, a tenth of a 256 × 256 decode and encode. Below it, the chain runs
  inline with `thread: false`.
- Where the pool has no threads (workerd) every transcode runs inline.
- A handler a bundler folded into the caller's file, a codec module in the caller's file, or a
  module a thread cannot import, runs the chain on the calling thread with the caller's
  `thread`, so each step may still offload; a thread that could not import a module stops
  further transcodes from trying.
- A header the probe cannot read (a bad file, a frame over `maxPixels`) runs inline, so the
  decoder that reports it is the one the chained calls would run.

### 5. Streams in and out

- The input is anything a decode takes. A stream is read on the calling thread only until its
  header is known; the thread then asks for each further chunk as its decoder reads, as a
  threaded decode does, so a download is read no faster than it decodes. Chunks are copied
  before transfer, since a default `ReadableStream`'s chunks may still belong to the caller.
- The thread writes the file's chunks back as the encoder writes them, copied out of the
  encoder's buffers and transferred, as plain `ArrayBuffer`s, never `SharedArrayBuffer`.
  `stream()` yields them as they arrive.
- Pixels never cross: only compressed bytes do, one way each.

### 6. Aborting, metadata and errors

- `signal`, or disposing the `EncodedImage`, terminates the thread (the pool replaces it) and
  cancels the input; inline, the chain's own signal handling applies. Readers fail with
  `"aborted"`.
- Metadata follows the chain. A decoder reports the file's orientation, Exif, ICC profile and
  XMP in its header; an operation keeps or updates them as it does when called; the encoder
  writes them only with `encode: { metadata: "keep" }`, ICC when it describes RGB and Exif
  without GPS. `["orient"]` turns the pixels upright and drops the orientation, which a user
  upload should start with.
- Failures are `ImageError`s through `@sdxc/result`, never throws. An error the pipeline raised
  crosses with its format, code and message, so a corrupt JPEG fails as `"jpeg"`/`"corrupt"`
  whether it decoded inline or on a thread. A crashed thread fails with `"corrupt"` and the
  `ThreadError` as `cause`, a closed pool with `"aborted"`.

### 7. Measured

On an Apple M5 at a load average of about 5, bundled with `bun build --splitting`, a
2400 × 1600 photo resized to 1200 px wide, chained calls and transcodes alternating, five runs
each, median milliseconds. The block is the longest a 1 ms interval fired late; CPU is the calling
thread's own time.

| Job (Bun 1.4.5 / Node 26.15.0) | Wall chained | Wall transcode | Block chained | Block transcode | CPU chained | CPU transcode |
| ------------------------------ | ------------ | -------------- | ------------- | --------------- | ----------- | ------------- |
| JPEG → WebP q75, one           | 124 / 150    | 146 / 179      | 1.5 / 2.4     | 1.9 / 1.3       | 5.1 / 8.0   | 1.3 / 1.1     |
| JPEG → WebP q75, 10 at once    | 468 / 617    | 466 / 626      | 15.0 / 23.6   | 2.4 / 1.9       | 50 / 70     | 4.7 / 10.2    |
| PNG → JPEG q85, one            | 47 / 60      | 52 / 71        | 1.7 / 1.7     | 1.5 / 1.3       | 4.3 / 8.7   | 1.0 / 1.0     |
| PNG → JPEG q85, 10 at once     | 232 / 304    | 192 / 244      | 18.5 / 27.1   | 2.3 / 2.9       | 49 / 69     | 5.8 / 8.4     |

- Ten at once cost the calling thread 7–10× less CPU, and its longest block falls from 15–27 ms
  to 2–3 ms: it no longer copies every decoded and resized row.
- Ten JPEG → WebP transcodes take as long as the chain, since both keep four threads busy; ten
  PNG → JPEG finish about 20% sooner.
- A single transcode is 10–20 ms slower than the chain, which overlaps the decode, the resize
  and the encode on three threads. The transcode runs them one after another on one thread, the
  price of keeping the pixels there; a server running many at once does not pay it.
- Measuring this found the chained calls deadlocked once concurrent pipelines reached the pool
  size, each consumer holding a thread while its source waited in the queue; ADR-227 records
  that fix.

## Consequences

### Positive

- A transcode costs the calling thread a header probe and two small copies instead of three
  jobs' worth of row copies, and one hop instead of three.
- Callers write one call for the most common server pipeline, with one place to pass `thread`,
  `signal` and `maxPixels`.

### Negative

- `ImageCodec` grows an optional member that each codec package fills in.
- Under a single-file bundle every operation's module is in the bundle, used or not.
- An `Images` registry or a codec without `modules` transcodes inline.

### Neutral

- The chained calls keep working, offloading step by step; the transcode is the fast path for
  a pipeline that never needs its intermediate pixels.

## Alternatives Considered

### 1. Route a `DecodedImage` from one job's thread to the next

A decode would leave its rows on its thread and hand a port to the next job. The caller can
still read the `DecodedImage`, so its pixels would have to come back anyway, and every pair of
jobs would need to agree on where the rows live.

### 2. A transcode task in each codec package

It would load only that codec, but a JPEG-to-WebP job needs two codecs, and the operations live
in `@sdxc/image`. One task that imports codecs by URL covers every pair.

### 3. Operations as builder functions (`steps.resize({ width })`)

Builders imported per operation would keep unused operations out of a single-file bundle, at
the cost of a second import for every operation a caller uses. Tuples read as the calls they
stand for, and a splitting bundler already keeps unused operations off the thread.

## References

- [ADR-227: Image and document work on threads](./ADR-227-platform-layer-threads-and-resize.md)
- [ADR-229: Image transforms as image subpaths](./ADR-229-image-transforms-as-image-subpaths.md)
- [ADR-230: Codec functions are subpath exports](./ADR-230-codec-functions-are-subpath-exports.md)
