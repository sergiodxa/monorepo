# @sdxc/image

The image type and codec contract PNG, JPEG and WebP implement, with content-sniffing decode.

## Installation

```sh
npm add @sdxc/image
```

Install the format packages you read alongside it:
[`@sdxc/jpeg`](https://www.npmjs.com/package/@sdxc/jpeg),
[`@sdxc/png`](https://www.npmjs.com/package/@sdxc/png) and
[`@sdxc/webp`](https://www.npmjs.com/package/@sdxc/webp). Failures are values from
[`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result).

## Usage

The package has six entry points:

| Entry point             | Exports                                                           |
| ----------------------- | ----------------------------------------------------------------- |
| `@sdxc/image`           | `Images`, `DecodedImage`, `EncodedImage`, `ImageError`, the types |
| `@sdxc/image/transform` | crops, rotations, filters, tone and color operations, `quantize`  |
| `@sdxc/image/resize`    | `resize`                                                          |
| `@sdxc/image/transcode` | `transcode`: decode, operations and encode in one call            |
| `@sdxc/image/analyze`   | colors, histograms, placeholders and perceptual hashes            |
| `@sdxc/image/thread`    | running a codec's work or an operation on a thread, for authors   |

### Decode whatever format the bytes are

```typescript
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";
import { webp } from "@sdxc/webp";

let images = new Images([jpeg, png, webp]);

let image = await images.decode(bytes).image();
if (isFailure(image)) return new Response(image.error.message, { status: 422 });
image.data.data; // Uint8ClampedArray, straight RGBA, 8 bits per channel
```

The codec is picked by the file's signature, never by its name or `Content-Type`. `decode`
returns a `DecodedImage` at once, and you await the reader you want.

### Decode a stream as it arrives

```typescript
if (!request.body) return new Response("No image", { status: 400 });
let decoding = images.decode(request.body, { signal: request.signal });
let info = await decoding.info(); // as soon as the header arrives
for await (let band of decoding) draw(band); // rows from the top as they decode
let image = await decoding.image(); // every pixel; the work ran once
```

### Transform, resize and encode

```typescript
import { resize } from "@sdxc/image/resize";
import { orient, sharpen } from "@sdxc/image/transform";
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/webp/encode";

export function thumbnail(upload: Blob): Response {
	let photo = orient(decode(upload));
	let thumb = sharpen(resize(photo, { width: 420 }));
	return new Response(encode(thumb, { quality: 80 }).stream(), {
		headers: { "content-type": "image/webp" },
	});
}
```

Every operation takes an `Image` or a `DecodedImage` and returns a `DecodedImage`, so they nest
and stream into the encoder band by band. When you need only the file, `transcode` runs the same
steps as one call, on one thread.

### Read data from pixels

```typescript
import { blurhash, dominantColor } from "@sdxc/image/analyze";
import { decode } from "@sdxc/jpeg/decode";

let decoding = decode(bytes);
let accent = await dominantColor(decoding); // Result<{ r, g, b, share } | undefined>
let placeholder = await blurhash(decoding, { x: 4, y: 3 }); // Result<string>
```

## API

### `@sdxc/image`

#### `new Images(codecs: ReadonlyArray<AnyImageCodec>)`

The codecs an app reads, tried in the order given and kept as `images.codecs`. Build one and
share it.

#### `images.find(bytes: Uint8Array): AnyImageCodec | undefined`

The codec whose `sniff` claims the first 32 bytes.

#### `images.byMimeType(type: string): AnyImageCodec | undefined`

The codec for a MIME type, ignoring case and parameters, so `"image/JPEG; q=1"` finds JPEG.

#### `images.probe(bytes: Uint8Array): Result<ImageInfo, ImageError>`

The header's facts, read without decoding a pixel. Bytes no codec claims fail with code
`"format"` and format `"unknown"`.

```typescript
let info = images.probe(bytes); // Result<{ format: "png", width, height, alpha }, ImageError>
```

#### `images.decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage`

Pixels from the codec that claims the input. A stream, `Blob` or async iterable is read once a
reader is called, sniffed from its first 32 bytes, and replayed into the codec. Unclaimed input
fails every reader with code `"format"`.

#### `DecodedImage<Decoded extends Image = Image>`

A decode, returned at once like a `Response` body. Readers can be called any number of times,
in any order; the work runs once. It is an `EventTarget`, async iterable and async disposable,
and `result instanceof DecodedImage` tells a decode from pixels in memory.

- `decoding.info(): Promise<Result<ImageInfo, ImageError>>`: the header, as soon as it
  arrives. Read alone, the decode pauses after the header, so a remote image is sized from its
  first bytes.
- `decoding.bands(): ReadableStream<ImageBand>`: rows from the top as they decode, replayed from
  the first row on every call.
- `decoding.image(): Promise<Result<Decoded, ImageError>>`: every pixel, once the last row has
  decoded.
- `for await (let band of decoding)`: the bands; a failure rejects the loop with the
  `ImageError`.
- `await using decoding = …`: leaving the scope aborts unfinished work, releasing a decode
  paused after its header and the stream it holds.

| Event      | Class                | Carries                                  |
| ---------- | -------------------- | ---------------------------------------- |
| `header`   | `ImageHeaderEvent`   | `event.info`                             |
| `progress` | `ImageProgressEvent` | `event.rows` final of `event.height`     |
| `load`     | `Event`              | nothing; the last row is final           |
| `error`    | `ImageErrorEvent`    | `event.error`, the readers' `ImageError` |

```typescript
let decoding = images.decode(upload, { signal: request.signal });
decoding.addEventListener("progress", (event) => report(event.rows / event.height), {
	signal: request.signal,
});
```

Adding a listener starts no work, and `progress` fires at most once per slice. The signal given
to `decode` stops the work; a listener's own signal only removes the listener.

#### `decoded<Decoded extends Image>(image: Decoded, info?: Partial<ImageInfo>): DecodedImage<Decoded>`

An `Image` already in memory as a `DecodedImage`. The header reports `format` (default
`"rgba"`), `alpha` (default `true`), and any `orientation` and `metadata` given.

#### `EncodedImage`

An encode, returned at once by a codec's `encode`. Like a decode it is an `EventTarget`, async
iterable and async disposable, and its readers share one run.

- `encoded.stream(): ReadableStream<Uint8Array<ArrayBuffer>>`: the file as the encoder writes it,
  replayed from the first byte on every call.
- `encoded.bytes(): Promise<Result<Uint8Array<ArrayBuffer>, ImageError>>`: the whole file.
- `encoded.blob(): Promise<Result<Blob, ImageError>>`: the whole file as a `Blob` typed with
  the codec's MIME type.
- `for await (let chunk of encoded)`: the chunks; `await using` aborts an unfinished encode
  and the decode feeding it.
- Events: `progress` (`ImageEncodeProgressEvent`: `event.bytes` written, `event.rows` of
  `event.height` read), `load` and `error`.

```typescript
import { encode } from "@sdxc/png/encode";

let bytes = await encode(image, { alpha: "keep" }).bytes();
let blob = await encode(image).blob(); // Result<Blob, ImageError>, typed image/png
for await (let chunk of encode(image)) socket.write(chunk);
```

An encode of a `DecodedImage` writes rows while the source still decodes. A source that breaks
the `Image` contract fails with code `"corrupt"` and a message naming the field.

#### `ImageCodec.RunOptions`

Every decode, encode, transform, resize and analysis takes these:

- `signal`: aborting fails every reader with code `"aborted"`, the signal's reason as `cause`,
  and cancels the input stream or the decode feeding the work.
- `budget`: milliseconds of work between yields to the event loop (default `8`); `Infinity`
  runs to the end.
- `maxPixels`: the most pixels a decode or an operation's output may hold (default
  `100_000_000`). A larger header fails with code `"unsupported"` before any buffer is
  allocated; `Infinity` lifts it. `probe` and encoders ignore it.
- `thread`: where a decode, an encode or a heavy operation runs. Unset, a large job goes to a
  shared [`@sdxc/threads`](https://www.npmjs.com/package/@sdxc/threads) pool and a small one runs
  inline; `false` keeps it inline, `true` uses the shared pool, and a `Pool` uses that pool.
  Cloudflare Workers have no threads, so every job runs inline there.

```typescript
let photo = await images.decode(upload, { maxPixels: 25_000_000, budget: 4 }).image();
```

On a thread, readers, events, aborts and errors behave as they do inline, and pixels and bytes
arrive in ordinary `ArrayBuffer`s. The shared pool starts its first thread on the first job sent
to it.

`resize` goes to a thread from 0.8 source megapixels, `blur` and `sharpen` from 0.32, and
`quantize` from 80 000 pixels; the other transforms run inline. Bundled, the threads need a build
that splits dynamic imports into chunks (`bun build --splitting`, esbuild, Vite).

Between slices the work yields with `scheduler.yield()` where the runtime has it, `setImmediate`
on Node and Bun, `scheduler.wait(0)` on Cloudflare Workers, and a `MessageChannel` message in
older browsers.

#### `ImageError`

An `Error` with the `format` of the codec that failed and a `code`. The message, and `cause`
where there is one, carry the format's own detail.

| Code          | When                                                                |
| ------------- | ------------------------------------------------------------------- |
| `format`      | The bytes are not this format, or no registered codec claims them   |
| `truncated`   | The file ends before the format says it should                      |
| `corrupt`     | A checksum, header, coded stream or `Image` to encode is invalid    |
| `unsupported` | A feature, an option or an image past `maxPixels` the codec refuses |
| `aborted`     | The caller's `signal` aborted; its reason is the `cause`            |

#### Events

- `ImageHeaderEvent`: `header`, with `info`.
- `ImageProgressEvent`: `progress` on a decode, with `rows` and `height`.
- `ImageEncodeProgressEvent`: `progress` on an encode, adding `bytes` written.
- `ImageErrorEvent`: `error`, with `error`; with no listener it is ignored.
- `ImageEventListener<E>`: a function or `handleEvent` object typed with the event it receives.

#### Metadata

A decode's `info()` reports the Exif `orientation` (absent means 1) and the raw `metadata`
blocks: `exif` (a TIFF structure), `icc` (an ICC profile) and `xmp`. A malformed block is left
out and never fails the decode.

Encoders write no metadata unless asked. `metadata: "keep"` copies an RGB profile and the Exif
block, with its GPS directory removed, from a `DecodedImage` source.

- `keptMetadata(info: ImageInfo): { icc?; exif? }`: what `metadata: "keep"` writes for a
  source.
- `readExifOrientation(exif: Uint8Array): ImageInfo.Orientation | undefined`: tag 0x0112, in
  either byte order, with or without an `Exif\0\0` prefix.
- `withoutExifGPS(exif: Uint8Array): Uint8Array | undefined`: a copy with the GPS directory
  removed and zeroed; `undefined` for a malformed block.
- `exifTiff(exif: Uint8Array): Uint8Array | undefined`: the TIFF structure, dropping an
  `Exif\0\0` prefix, as a view of the same memory.

#### For codec authors

A codec's `decode` and `encode` return the package's readers around the codec's own work, which
gives every format the same replay, pause after the header, abort and error behavior.

```typescript
import type { ImageCodec } from "@sdxc/image";

import { checkMaxPixels, createSlicer, DecodedImage, ImageError } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

export function decodeToy(input: DecodedImage.Input, options?: ImageCodec.RunOptions) {
	return new DecodedImage("toy", input, options, async (job) => {
		let bytes = await job.bytes();
		if (isFailure(bytes)) return bytes;
		let { width, height } = readHeader(bytes.data);
		let fits = checkMaxPixels("toy", width, height, job.maxPixels);
		if (isFailure(fits)) return fits;
		let image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
		let resumed = await job.header({ format: "toy", width, height, alpha: true }, image);
		if (isFailure(resumed)) return resumed; // aborted while paused
		let slicer = createSlicer("toy", { signal: job.signal, budget: job.budget });
		for (let y = 0; y < height; y++) {
			if (!decodeRow(bytes.data, image, y)) {
				return failure(new ImageError("toy", "corrupt", `Row ${y} is invalid`));
			}
			job.rows(y + 1);
			if (slicer.due(width)) {
				let next = await slicer.yield();
				if (isFailure(next)) return next;
			}
		}
		return success(undefined);
	});
}
```

- `new DecodedImage(format, input, options, decoder)`: the decoder reads `job.input` or
  `job.bytes()`, awaits `job.header(info, image)`, publishes rows with `job.rows(count)`, and
  resolves to a `Result`. `job.header` resolves once a reader wants pixels.
- `new EncodedImage(codec, source, options, encoder)`: `codec` is `{ format, mimeType }` or a
  bare format. The encoder reads `job.info()`, `job.bands()` or `job.image()` and writes with
  `job.write(chunk)`; it runs only for a valid source.
- `createSlicer(format: string, options?: Slicer.Options): Slicer`: after each unit call
  `slicer.due(pixels)`, and when it is true `await slicer.yield()`. Where the clock stands
  still, as in workerd, a slice ends after `budget * pixelsPerMs` pixels (default 20 000/ms).
- `checkMaxPixels(format, width, height, maxPixels?): Result<void, ImageError>`: the
  `maxPixels` check, run before allocating. `DEFAULT_MAX_PIXELS` is `100_000_000`.

A source with an `image()` method is read as a decode, so a `DecodedImage` from another
installed copy of this package encodes too.

`@sdxc/image/thread` runs a codec's decoder or encoder on a thread. `threadedDecoder` and
`threadedEncoder` wrap the codec's own work and decide where it runs; `serveDecode` and
`serveEncode` run that work inside the codec's task handler, a file of its own declared with
`createTask` from `@sdxc/threads`. `offload` and `serveOperation` do the same for an operation
that returns a `DecodedImage`, given its cost estimate. A codec object's optional `modules`
loads the task files that also export its public `decode` and `encode`, so `transcode` can run
the codec on a thread by their URLs.

#### Types

- `Image`: `{ width; height; data: Uint8ClampedArray }`, straight RGBA, top row first: the
  layout of the web's [`ImageData`](https://developer.mozilla.org/en-US/docs/Web/API/ImageData).
- `ImageInfo`: `{ format; width; height; alpha; orientation?; metadata? }`, as the header
  declares. `ImageInfo.Orientation` is `1` to `8`; `ImageInfo.Metadata` is `{ exif?; icc?; xmp? }`.
- `ImageBand`: `{ y; width; height; data }`, rows from `y` laid out like `Image.data`.
- `ImageCodec<EncodeOptions, Decoded>`: `format`, `mimeType`, `extensions`, `sniff`, `probe`,
  `decode`, and `encode` on formats that write.
- `AnyImageCodec`: a codec of any format, as `Images` holds it.
- `DecodedImage.Input`: `Uint8Array`, `ArrayBuffer`, `Blob`, `ReadableStream<Uint8Array>` or
  `AsyncIterable<Uint8Array>`, so a Node stream needs no adapter.
- `DecodedImage.Job`, `DecodedImage.Decoder`, `EncodedImage.Job`, `EncodedImage.Encoder`,
  `EncodedImage.Format`: what the constructors above take.
- `DecodedImage.EventMap`, `EncodedImage.EventMap`: event classes by type.
- `Slicer`, `Slicer.Options`: what `createSlicer` returns and takes.

### `@sdxc/image/transform`

Operations that take an `Image` or a `DecodedImage` and return a `DecodedImage` at once. Each
takes `ImageCodec.RunOptions`, as its options object or a last argument.

- An option out of range fails the readers with code `"unsupported"`.
- A broken `Image` fails with `"corrupt"`, a failed source with its own error.
- A streaming operation emits rows as the source's arrive. The others read the whole source
  first, but still report their size from its header.

```typescript
import { blur, flatten, sharpen, smartCrop } from "@sdxc/image/transform";
import { decode } from "@sdxc/jpeg/decode";

let card = sharpen(smartCrop(decode(upload), { aspect: 1200 / 630 }));
let backdrop = blur(card, { sigma: 12 });
let opaque = flatten(logo, "#fff");
```

#### Geometry

- `crop(source, { left, top, width, height })`: cuts a rectangle inside the source, reading
  only the rows it covers. Streams.
- `extend(source, { top?, right?, bottom?, left?, background? })`: pads with a color,
  transparent black by default. Streams.
- `rotate(source, angle, options?)`: turns clockwise by a multiple of 90°, negative angles
  counterclockwise. The Exif orientation is kept.
- `flip(source, options?)` / `flop(source, options?)`: mirrors top to bottom / left to right;
  `flop` streams.
- `trim(source, { threshold = 10, background? })`: crops the border matching the top-left
  pixel or `background`. An image that is all border comes back whole.

#### Orientation and color

- `orient(source, options?)`: applies all eight Exif orientations and reports orientation 1,
  with the Exif rewritten to match. Orientation 1 streams through.
- `toSRGB(source, { profile? })`: converts through the ICC profile into sRGB and drops `icc`
  from the header. Streams.
- `ColorProfile`: a parsed ICC profile, for converting pixels yourself.

`toSRGB` handles matrix and curve profiles (Display P3, Adobe RGB, ProPhoto), gray and
lookup-table profiles. An image with no profile, or already sRGB, passes through as the same
pixels. `profile` is the only way to convert an `Image` in memory.

```typescript
import { ColorProfile } from "@sdxc/image/transform";
import { isSuccess } from "@sdxc/result";

let profile = ColorProfile.parse(iccBytes); // Result<ColorProfile, ImageError>, format "icc"
if (isSuccess(profile) && !profile.data.isSRGB) profile.data.convert(image.data); // in place
```

`profile.colorSpace` is `"RGB"`, `"GRAY"` or `"CMYK"`; a CMYK profile converts ink values to
opaque RGB. `convert(pixels, start?, end?)` converts a byte range.

#### Filters

- `blur(source, { sigma })`: Gaussian blur in premultiplied alpha, `sigma` above 0 and up to 1000. Exact up to 2; above it three box passes match it at the same cost. Streams.
- `sharpen(source, { sigma = 1, amount = 1, threshold = 0 })`: unsharp mask, with no halo
  against transparency. Streams.
- `smartCrop(source, { width, height } | { aspect })`: crops the window with the most edges,
  detail, saturation and skin tones.
- `smartCropRegion(source, options): Promise<Result<Region, ImageError>>`: the window
  `smartCrop` would cut, for a caller that crops or resizes itself.

#### Tone

Each of these streams and keeps alpha, except `normalize`, which reads the whole source.

- `grayscale(source, options?)`: Rec. 709 luminance, computed in linear light.
- `modulate(source, { brightness = 1, saturation = 1, hue = 0 })`: CSS's `brightness()`,
  `saturate()` and `hue-rotate()` in one matrix.
- `contrast(source, amount, options?)`: CSS's `contrast()` around mid-gray, 0 to 100.
- `gamma(source, value, options?)`: each channel raised to `1 / value`, from 0.01 to 100.
- `invert(source, options?)`: the negative.
- `tint(source, color, options?)`: luminance mapped onto black → `color` → white.
- `duotone(source, dark, light, options?)`: luminance mapped onto `dark` → `light`.
- `normalize(source, { lower = 1, upper = 99 })`: stretches those luma percentiles to black
  and white, one table for every channel so hues stay.
- `flatten(source, background, options?)`: composites onto a color, opaque when the color is.

#### `quantize(source, { colors = 256, dither = true, quality = 80 }): DecodedImage`

Reduces the image to at most `colors` distinct RGBA values, the same output for the same input.
`dither` diffuses error Floyd–Steinberg; `quality` (0 to 100) sets how many k-means passes
refine the palette. `@sdxc/png` writes the result as an indexed file.

#### Types

`Color` is `{ r, g, b, a? }` from 0 to 255 or a CSS hex string. `Region` is `{ left, top,
width, height }`. The options types are `CropOptions`, `ExtendOptions`, `TrimOptions`,
`BlurOptions`, `SharpenOptions`, `SmartCropOptions`, `ModulateOptions`, `NormalizeOptions`,
`QuantizeOptions` and `ToSRGBOptions`.

### `@sdxc/image/resize`

#### `resize(source: Image | DecodedImage, options?: ResizeOptions): DecodedImage`

Scales the image, filtering source rows as they arrive and holding only the few the filter
needs. Filtering happens in premultiplied alpha, so transparent pixels lend no dark fringe.

```typescript
import { resize } from "@sdxc/image/resize";

let thumb = await resize(photo, { width: 420 }).image(); // the height keeps the aspect ratio
let card = resize(decoding, { width: 1200, height: 630, signal }); // cover: fill, crop center
```

- `width`, `height`: positive integers. One alone keeps the aspect ratio; an output the size of
  the source is the source unchanged.
- `fit`, with both (`FitName`): `"cover"` (default) fills and crops the center, `"contain"`
  fits inside, `"fill"` stretches.
- `filter` (`FilterName`): `"lanczos3"` (default, sharpest), `"mitchell"` (rings less),
  `"box"` (exact area average) or `"bilinear"` (softest and fastest).

Aborting the signal also aborts the decode feeding the resize.

### `@sdxc/image/transcode`

#### `transcode(input: DecodedImage.Input, options: TranscodeOptions): EncodedImage`

Decodes `input`, applies `operations` and encodes the result, writing the same bytes as the
chained calls. On a thread the whole chain runs in one job, so only the compressed file crosses,
in and out; the pixels never reach the calling thread.

```typescript
import { transcode } from "@sdxc/image/transcode";
import { jpeg } from "@sdxc/jpeg";
import { webp } from "@sdxc/webp";

let file = transcode(upload, {
	from: jpeg,
	to: webp,
	operations: [["orient"], ["resize", { width: 1600 }], ["sharpen", { amount: 0.5 }]],
	encode: { quality: 80 },
	signal,
});
let bytes = await file.bytes(); // or file.stream(), as the encoder writes
```

- `from`: the input's codec, or an `Images` registry that picks one by the input's first bytes.
- `to`: the output's codec; `encode` takes its options, typed by it.
- `operations` (`Operation[]`): each a tuple of an operation's name and its arguments after the
  source, as the function takes them, without run options: `["resize", { width }]`,
  `["rotate", 90]`, `["duotone", dark, light]`. Every operation of `@sdxc/image/transform`
  and `resize` is available.
- `thread`: unset, a source of 65 536 pixels or more (or a resize to that size) goes to a
  thread; `false` runs the chain here in slices, `true` or a `Pool` sends it to that pool.
  Workers runtimes run it here. A codec without thread modules, or a single-file bundle, runs
  the chained calls here, each step deciding where it runs.
- `signal`, `budget` and `maxPixels` apply to every step.

A stream input is read here only until its header, then as the decoder asks for more. Failures
are the failing step's `ImageError`, with its format, code and message, wherever it ran.

### `@sdxc/image/analyze`

Functions that read an `Image` or a `DecodedImage` and resolve to a `Result<T, ImageError>`.
Each takes `ImageCodec.RunOptions` and yields between slices; aborting cancels the decode it
reads.

```typescript
import { averageColor, histogram, isOpaque } from "@sdxc/image/analyze";

let average = await averageColor(decoding); // Result<{ r, g, b, a }>
let bins = await histogram(decoding); // Result<{ red, green, blue, alpha, luma }>
let opaque = await isOpaque(decoding); // stops at the first non-opaque pixel
```

- `averageColor(source, options?)`: `{ r, g, b, a }`, color weighted by alpha.
- `histogram(source, options?)`: 256-bin `Uint32Array`s of red, green, blue, alpha and Rec.
  709 luma.
- `isOpaque(source, options?)`: `true` at once when the header declares no alpha.
- `palette(source, { colors = 5 })`: `{ r, g, b, share }[]`, largest share first, from up to
  65 536 pixels clustered in Oklab. Deterministic; transparent pixels are ignored.
- `dominantColor(source, options?)`: the largest of a five-color palette, `undefined` for a
  fully transparent image.
- `blurhash(source, { x = 4, y = 3 })`: the BlurHash string, character for character the
  `blurhash` package's `encode`. It reads every pixel, so resize a large photo first.
- `thumbhash(source, options?)`: the ThumbHash bytes, byte for byte the `thumbhash` package's
  `rgbaToThumbHash`. A larger image is box-averaged to fit 100 × 100 first.
- `perceptualHash(source, options?)`: a 64-bit pHash as 16 hex digits.
- `hashDistance(a: string, b: string): number`: the differing bits of two hashes. A resized or
  recompressed copy lands within a few, a different picture around 32.

The types are `Color`, `AverageColor`, `Histogram`, `PaletteColor`, `PaletteOptions` and
`BlurhashOptions`.

## Pattern: Social Card From a Photo

Fetch a photo, turn it upright in sRGB, crop to the most interesting 1200 × 630 window, and
answer a WebP. The decode, crop, resize and encode share one pass over the pixels.

```typescript
import { dominantColor } from "@sdxc/image/analyze";
import { resize } from "@sdxc/image/resize";
import { orient, sharpen, smartCrop, toSRGB } from "@sdxc/image/transform";
import { decode } from "@sdxc/jpeg/decode";
import { isFailure } from "@sdxc/result";
import { encode } from "@sdxc/webp/encode";

export async function socialCard(photoURL: string, signal: AbortSignal): Promise<Response> {
	let response = await fetch(photoURL, { signal });
	if (!response.ok || !response.body) return new Response("Photo not found", { status: 404 });

	let photo = toSRGB(orient(decode(response.body, { signal })));
	let cropped = smartCrop(photo, { aspect: 1200 / 630 });
	let card = sharpen(resize(cropped, { width: 1200, height: 630 }), { sigma: 0.8 });

	let accent = await dominantColor(card, { signal });
	if (isFailure(accent)) return new Response(accent.error.message, { status: 422 });
	let { r, g, b } = accent.data ?? { r: 0, g: 0, b: 0 };

	let file = await encode(card, { quality: 82, signal }).blob(); // typed image/webp
	if (isFailure(file)) return new Response(file.error.message, { status: 422 });
	return new Response(file.data, { headers: { "x-accent-color": `rgb(${r} ${g} ${b})` } });
}
```

## Pattern: Placeholders While an Image Loads

Compute a BlurHash and a ThumbHash once, when the image is stored, and render them while the
real file loads. BlurHash reads every pixel, so it runs on a small copy.

```typescript
import { Images } from "@sdxc/image";
import { blurhash, thumbhash } from "@sdxc/image/analyze";
import { resize } from "@sdxc/image/resize";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";
import { webp } from "@sdxc/webp";

let images = new Images([jpeg, png, webp]);

export async function placeholders(file: Blob) {
	let small = resize(images.decode(file), { width: 64 });
	let blur = await blurhash(small, { x: 4, y: 3 });
	if (isFailure(blur)) return blur;
	let thumb = await thumbhash(small);
	if (isFailure(thumb)) return thumb;
	return { blurhash: blur.data, thumbhash: btoa(String.fromCharCode(...thumb.data)) };
}
```

## Pattern: Shrink PNG Output With `quantize`

A screenshot or diagram rarely needs more than a few hundred colors. Quantized, `@sdxc/png`
writes it as an indexed file; keep it only when it is smaller.

```typescript
import type { Image } from "@sdxc/image";

import { quantize } from "@sdxc/image/transform";
import { encode } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";

export async function smallestPNG(image: Image) {
	let truecolor = await encode(image).bytes();
	if (isFailure(truecolor)) return truecolor;
	let indexed = await encode(quantize(image, { colors: 128 })).bytes();
	if (isFailure(indexed)) return truecolor;
	return indexed.data.length < truecolor.data.length ? indexed : truecolor;
}
```

## Pattern: Convert Between Formats With `Images`

Detect the input by its bytes and pick the output by MIME type, so one handler converts any
registered format to any other.

```typescript
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";
import { webp } from "@sdxc/webp";

let images = new Images([jpeg, png, webp]);

export async function convert(request: Request): Promise<Response> {
	let bytes = new Uint8Array(await request.arrayBuffer());
	let source = images.find(bytes);
	if (!source) return new Response("Unsupported image", { status: 415 });

	let wanted = new URL(request.url).searchParams.get("to") ?? source.mimeType;
	let target = images.byMimeType(wanted);
	if (!target?.encode) return new Response(`Cannot write ${wanted}`, { status: 406 });

	let file = await target.encode(source.decode(bytes)).blob(); // typed target.mimeType
	if (isFailure(file)) return new Response(file.error.message, { status: 422 });
	return new Response(file.data);
}
```

## Pattern: User-Uploaded Photo to a Resized WebP

Phones store photos sideways with an orientation tag, in sizes no page shows. Turn them upright,
fit them in 1600 × 1600, and write WebP without the camera's metadata, in one job off the
request's thread.

```typescript
import { Images } from "@sdxc/image";
import { transcode } from "@sdxc/image/transcode";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";
import { webp } from "@sdxc/webp";

let images = new Images([jpeg, png, webp]);

export async function upload(request: Request, key: string): Promise<Response> {
	if (!request.body) return new Response("No image", { status: 400 });
	let file = transcode(request.body, {
		from: images,
		to: webp,
		operations: [["orient"], ["resize", { width: 1600, height: 1600, fit: "contain" }]],
		encode: { quality: 80 },
		maxPixels: 50_000_000,
		signal: request.signal,
	});
	let bytes = await file.bytes();
	if (isFailure(bytes)) return new Response(bytes.error.message, { status: 422 });
	await bucket.put(key, bytes.data);
	return new Response(null, { status: 201 });
}
```

The upload streams to the thread as it decodes, so a large photo never sits in memory whole on
the request's thread. WebP drops Exif and GPS unless `encode` sets `metadata: "keep"`.

## Pattern: Refuse Huge Uploads

`probe` reads the size from the header without decoding, so an oversized upload is refused
before any work. `maxPixels` backs it up: a forged header fails before the buffer is allocated.

```typescript
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";
import { webp } from "@sdxc/webp";

let images = new Images([jpeg, png, webp]);
let maxPixels = 24_000_000;

export async function readUpload(file: File) {
	let bytes = await file.bytes();
	let info = images.probe(bytes);
	if (isFailure(info)) return { status: 415, error: info.error.message };
	if (info.data.width * info.data.height > maxPixels) {
		return { status: 413, error: `${info.data.width}×${info.data.height} is too large` };
	}
	let image = await images.decode(bytes, { maxPixels }).image();
	if (isFailure(image)) return { status: 422, error: image.error.message };
	return { status: 200, image: image.data };
}
```

## Pattern: Upright Phone Photos in sRGB

Phones store pixels sideways with an Exif orientation, often in Display P3. `orient` and
`toSRGB` fix both as the rows stream, so the result looks right in any viewer.

```typescript
import { orient, toSRGB } from "@sdxc/image/transform";
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/jpeg/encode";

export function normalizePhoto(body: ReadableStream<Uint8Array>): Response {
	let photo = toSRGB(orient(decode(body)));
	return new Response(encode(photo, { quality: 86 }).stream(), {
		headers: { "content-type": "image/jpeg" },
	});
}
```

## Pattern: Strip Location but Keep the Color Profile

Encoders write no metadata by default, which also drops the color profile. `metadata: "keep"`
copies the profile and the Exif block with its GPS directory removed.

```typescript
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/jpeg/encode";

export function withoutLocation(upload: Blob) {
	return encode(decode(upload), { quality: 90, metadata: "keep" }).blob();
}
```

`withoutExifGPS(exif)` from `@sdxc/image` does the same to an Exif block you store yourself.

## Pattern: Square Avatars With `smartCrop`

Crop to the most salient square before scaling down, so a face off-center stays in frame.

```typescript
import { resize } from "@sdxc/image/resize";
import { orient, smartCrop } from "@sdxc/image/transform";
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/webp/encode";

export function avatar(upload: Blob, size = 256) {
	let square = smartCrop(orient(decode(upload)), { aspect: 1 });
	return encode(resize(square, { width: size, height: size }), { quality: 80 }).bytes();
}
```

Store `smartCropRegion(photo, { aspect: 1 })` instead to crop at other sizes later.

## Pattern: Stop Work When the Client Disconnects

Pass the request's signal to the decode, and every operation built on it stops at its next
slice when the client goes away. `await using` releases the decode on every early return.

```typescript
import { Images } from "@sdxc/image";
import { resize } from "@sdxc/image/resize";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";
import { encode } from "@sdxc/webp/encode";

let images = new Images([jpeg, png]);

export async function thumbnail(request: Request): Promise<Response> {
	if (!request.body) return new Response("No image", { status: 400 });
	let signal = AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]);
	await using decoding = images.decode(request.body, { signal });
	let info = await decoding.info();
	if (isFailure(info)) return new Response(info.error.message, { status: 422 });
	if (info.data.width < 320) return new Response("Too small", { status: 422 }); // released here
	let file = await encode(resize(decoding, { width: 320, signal }), { signal }).blob();
	if (isFailure(file)) return new Response(file.error.message, { status: 422 });
	return new Response(file.data);
}
```

## Pattern: Find Near-Duplicate Images

A perceptual hash survives resizing and recompression, so comparing it against stored hashes
finds the same picture uploaded twice.

```typescript
import { hashDistance, perceptualHash } from "@sdxc/image/analyze";
import { decode } from "@sdxc/jpeg/decode";
import { isFailure } from "@sdxc/result";

export async function findDuplicate(upload: Blob, stored: Map<string, string>) {
	let hash = await perceptualHash(decode(upload));
	if (isFailure(hash)) return hash;
	for (let [id, known] of stored) if (hashDistance(hash.data, known) <= 8) return { id };
	return { hash: hash.data };
}
```

## Performance

The resize, transform and analyze entry points against pure-JavaScript libraries, on generated
photos and cards, with [sharp](https://www.npmjs.com/package/sharp) (native libvips) as a
reference:

- Resize: pica's JavaScript resizer, jimp, and image-js, which resizes bicubic.
- Analysis: the BlurHash and ThumbHash reference encoders, Color Thief and node-vibrant.
- Quantize: image-q, plus sharp's libimagequant palette.
- Transforms: jimp and image-js.
- Transcode: the same steps as chained calls, and sharp's own pipeline.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                                |   @sdxc/image | blurhash 2.0.5 | thumbhash 0.1.1 | sharp 0.35.6 resize + thumbhash (native) | colorthief 3.5.0 | node-vibrant 4.0.4 | sharp 0.35.6 `stats().dominant` (native) | sharp 0.35.6 `stats()` (native) |   image-q 4.0.0 | sharp 0.35.6 palette (libimagequant, native) | pica 10.0.3 (JS) |    jimp 2.3.1 | image-js 1.7.1 (bicubic) | sharp 0.35.6 `resize` (native) | sharp 0.35.6 (native) | @sdxc/image chained calls |
| ---------------------------------------- | ------------: | -------------: | --------------: | ---------------------------------------: | ---------------: | -----------------: | ---------------------------------------: | ------------------------------: | --------------: | -------------------------------------------: | ---------------: | ------------: | -----------------------: | -----------------------------: | --------------------: | ------------------------: |
| blurhash 4×3, card 1200×630              |   10.7 (11.4) |  195.1 (199.2) |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |                       |                           |
| thumbhash, 100×53                        |   0.15 (0.16) |                |     0.18 (0.20) |                                          |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |                       |                           |
| thumbhash, card 1200×630                 |     2.6 (2.9) |                |                 |                                2.4 (2.5) |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |                       |                           |
| palette 5 colors, card 1200×630          |   0.19 (0.23) |                |                 |                                          |        4.7 (5.8) |          1.0 (2.0) |                               9.8 (11.6) |                                 |                 |                                              |                  |               |                          |                                |                       |                           |
| average color + histogram, card 1200×630 |     1.8 (1.9) |                |                 |                                          |                  |                    |                                          |                     10.2 (14.2) |                 |                                              |                  |               |                          |                                |                       |                           |
| quantize photo 2400×1029                 | 267.0 (285.1) |                |                 |                                          |                  |                    |                                          |                                 | 3797.8 (4130.3) |                              3456.8 (3825.2) |                  |               |                          |                                |                       |                           |
| quantize JPEG card 1200×630              |  87.9 (106.2) |                |                 |                                          |                  |                    |                                          |                                 |  837.7 (1021.4) |                                187.5 (215.8) |                  |               |                          |                                |                       |                           |
| quantize card RGBA 1200×630              |   30.7 (33.0) |                |                 |                                          |                  |                    |                                          |                                 |   612.1 (653.8) |                                  38.8 (39.6) |                  |               |                          |                                |                       |                           |
| Resize card photo 1200×800 → 420×280     |     6.2 (6.8) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |        7.8 (9.3) |     8.8 (9.4) |              17.3 (19.4) |                      1.5 (1.9) |                       |                           |
| Resize poster 4000×3000 → 2756×2067      | 102.3 (121.7) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |    140.9 (178.9) | 168.1 (177.9) |            864.9 (886.7) |                    18.8 (23.7) |                       |                           |
| Resize upscale 600×400 → 1200×800        |     7.6 (8.3) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |      10.5 (12.0) |   12.1 (13.3) |            117.0 (118.1) |                      4.6 (5.4) |                       |                           |
| blur σ 2, card 1200×630                  |   15.1 (15.8) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |   23.5 (24.6) |              57.7 (70.7) |                                |             2.1 (2.5) |                           |
| blur σ 10, card 1200×630                 |   13.7 (15.0) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |   91.8 (98.0) |            159.0 (182.7) |                                |             4.5 (6.0) |                           |
| sharpen σ 1, card 1200×630               |    9.9 (11.0) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |   19.2 (22.8) |                          |                                |           23.9 (28.6) |                           |
| crop 600×400, card 1200×630              |   0.05 (0.07) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |   0.09 (0.31) |                2.1 (2.7) |                                |           0.15 (0.18) |                           |
| rotate 90°, card 1200×630                |   0.36 (0.68) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |     1.2 (1.5) |                2.1 (2.9) |                                |           0.48 (0.79) |                           |
| smartCrop 1:1, photo 3000×2000           |     3.6 (4.9) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |           16.1 (17.2) |                           |
| modulate, card 1200×630                  |     2.6 (3.6) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |   68.2 (70.2) |                          |                                |             6.3 (7.4) |                           |
| transcode JPEG 2400×1600 → WebP 1200 px  | 146.4 (151.3) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |           60.1 (69.2) |             144.6 (160.4) |
| transcode PNG 1200×630 → JPEG            |   15.5 (17.8) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |           10.1 (13.2) |               15.2 (16.5) |

| Node 26.15.0                             |   @sdxc/image | blurhash 2.0.5 | thumbhash 0.1.1 | colorthief 3.5.0 | node-vibrant 4.0.4 |   image-q 4.0.0 | pica 10.0.3 (JS) |    jimp 2.3.1 | image-js 1.7.1 (bicubic) | @sdxc/image chained calls |
| ---------------------------------------- | ------------: | -------------: | --------------: | ---------------: | -----------------: | --------------: | ---------------: | ------------: | -----------------------: | ------------------------: |
| blurhash 4×3, card 1200×630              |   15.6 (16.7) |  258.0 (272.0) |                 |                  |                    |                 |                  |               |                          |                           |
| thumbhash, 100×53                        |   0.18 (0.18) |                |     0.21 (0.23) |                  |                    |                 |                  |               |                          |                           |
| thumbhash, card 1200×630                 |     5.5 (5.6) |                |                 |                  |                    |                 |                  |               |                          |                           |
| palette 5 colors, card 1200×630          |   0.41 (0.57) |                |                 |        5.1 (7.5) |          1.3 (1.4) |                 |                  |               |                          |                           |
| average color + histogram, card 1200×630 |     2.4 (2.5) |                |                 |                  |                    |                 |                  |               |                          |                           |
| quantize photo 2400×1029                 | 424.7 (460.2) |                |                 |                  |                    | 4545.3 (8990.7) |                  |               |                          |                           |
| quantize JPEG card 1200×630              | 142.0 (161.9) |                |                 |                  |                    | 1041.7 (2360.2) |                  |               |                          |                           |
| quantize card RGBA 1200×630              |   49.6 (76.1) |                |                 |                  |                    |  826.6 (2100.3) |                  |               |                          |                           |
| Resize card photo 1200×800 → 420×280     |   10.7 (18.7) |                |                 |                  |                    |                 |      10.4 (12.1) |   13.4 (14.2) |              30.1 (32.2) |                           |
| Resize poster 4000×3000 → 2756×2067      | 152.2 (163.7) |                |                 |                  |                    |                 |    182.9 (293.0) | 226.0 (233.5) |          1446.1 (1504.2) |                           |
| Resize upscale 600×400 → 1200×800        |   12.4 (13.7) |                |                 |                  |                    |                 |      14.4 (16.0) |   17.4 (18.3) |            201.5 (221.0) |                           |
| blur σ 2, card 1200×630                  |   24.0 (26.8) |                |                 |                  |                    |                 |                  |   32.7 (33.7) |              66.1 (81.7) |                           |
| blur σ 10, card 1200×630                 |   19.7 (20.8) |                |                 |                  |                    |                 |                  | 124.0 (137.9) |            218.0 (233.2) |                           |
| sharpen σ 1, card 1200×630               |   15.9 (25.7) |                |                 |                  |                    |                 |                  |   25.8 (38.6) |                          |                           |
| crop 600×400, card 1200×630              |   0.06 (0.14) |                |                 |                  |                    |                 |                  |   0.11 (0.25) |                2.8 (3.3) |                           |
| rotate 90°, card 1200×630                |    0.86 (1.4) |                |                 |                  |                    |                 |                  |    8.2 (11.1) |                3.1 (4.1) |                           |
| smartCrop 1:1, photo 3000×2000           |     6.9 (9.7) |                |                 |                  |                    |                 |                  |               |                          |                           |
| modulate, card 1200×630                  |     4.2 (4.9) |                |                 |                  |                    |                 |                  |   69.2 (72.8) |                          |                           |
| transcode JPEG 2400×1600 → WebP 1200 px  | 187.6 (220.0) |                |                 |                  |                    |                 |                  |               |                          |             185.7 (222.9) |
| transcode PNG 1200×630 → JPEG            |   17.8 (21.4) |                |                 |                  |                    |                 |                  |               |                          |               16.7 (18.3) |

| File size                   | @sdxc/image | image-q 4.0.0 | sharp 0.35.6 palette (libimagequant, native) |
| --------------------------- | ----------: | ------------: | -------------------------------------------: |
| quantize photo 2400×1029    |      987 KB |        885 KB |                                       790 KB |
| quantize JPEG card 1200×630 |      350 KB |        339 KB |                                       329 KB |
| quantize card RGBA 1200×630 |       23 KB |         26 KB |                                        18 KB |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/image": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
