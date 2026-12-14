# @sdxc/image

The image type and codec contract PNG, JPEG and WebP implement, with content-sniffing decode.

## Installation

```sh
npm add @sdxc/image
```

Install the format packages you read alongside it, such as
[`@sdxc/png`](https://www.npmjs.com/package/@sdxc/png). Failures are values from
[`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result).

## Usage

### Decode whatever format the bytes are

```typescript
import { Images } from "@sdxc/image";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";

let images = new Images([png]);

let image = await images.decode(bytes).image();
if (isFailure(image)) return new Response(image.error.message, { status: 422 });
image.data.data; // Uint8ClampedArray, straight RGBA, 8 bits per channel
```

The codec is picked by the file's signature, never by its name or `Content-Type`. `decode`
returns a `DecodedImage` at once, like a `Response` body, and you await the reader you want.

### Decode a stream as it arrives

```typescript
let decoding = images.decode(request.body, { signal: request.signal });
let info = await decoding.info(); // as soon as the header arrives
for await (let band of decoding) draw(band); // rows from the top as they decode
let image = await decoding.image(); // every pixel
```

`decode` takes a `Uint8Array`, an `ArrayBuffer`, a `Blob` or `File`, a `ReadableStream`, or any
async iterable of `Uint8Array` chunks, so a Node stream (`fs.createReadStream(path)`) needs no
adapter.

Readers can be called any number of times, in any order; the work runs once. A decode read only
through `info()` pauses after the header, so `images.decode(response.body).info()` sizes a remote
image from its first bytes. A later `image()` or `bands()` resumes it from there, and aborting
the signal cancels the stream.

### Follow progress with events

`DecodedImage` and `EncodedImage` are `EventTarget`s: a decode dispatches `header`, `progress`,
`load` and `error`, an encode `progress`, `load` and `error`. Listeners take the standard
options, so the request's signal removes them when the client goes away:

```typescript
let decoding = images.decode(request.body, { signal: request.signal });
decoding.addEventListener("progress", (event) => report(event.rows / event.height), {
	signal: request.signal,
});
```

The signal given to `decode` or `encode` stops the work; a listener's signal only removes the
listener. To stop listening once the work is done, combine the request's signal with your own
controller:

```typescript
let listening = new AbortController();
let signal = AbortSignal.any([request.signal, listening.signal]);
decoding.addEventListener("progress", (event) => report(event.rows / event.height), { signal });
decoding.addEventListener("load", () => listening.abort(), { once: true });
```

Adding a listener starts no work, `progress` fires at most once per slice of work, and `error`
accompanies the readers' failure (with no listener it is ignored). `events.once(decoding,
"load")` from `node:events` works too.

### Clean up with `await using`

```typescript
await using decoding = images.decode(request.body);
let info = await decoding.info();
if (info.data.width > 4096) return tooLarge(); // the paused decode and its input are released
```

Leaving the scope aborts unfinished work with an `"AbortError"` `DOMException`, releasing a
decode paused after its header and the stream it holds; a finished decode or encode is left as
it is.

### Read the size of bytes in memory

```typescript
let info = images.probe(bytes); // Result<{ format: "png", width, height, alpha }, ImageError>
```

### Encode through the codec

```typescript
import { png } from "@sdxc/png";

let bytes = await png.encode(image, { alpha: "keep" }).bytes();
return new Response(png.encode(image).stream(), { headers: { "Content-Type": "image/png" } });
for await (let chunk of png.encode(image)) socket.write(chunk);
let blob = await png.encode(image).blob(); // Result<Blob, ImageError>, typed image/png
```

`quantize(image, { colors: 64 })` from `@sdxc/image/transform` reduces an image to a dithered
palette, which `@sdxc/png` writes as a much smaller indexed file.

Each codec types its own options, so they are checked against the format. `encode` also takes a
`DecodedImage`, so a transcode encodes rows while the source is still decoding.

### Metadata, orientation and color

A decode's `info()` reports the Exif `orientation` (absent means 1) and the raw `metadata` the
file carries: `exif` (a TIFF block), `icc` (an ICC profile) and `xmp`. JPEG reads them from
`APP1`, `APP2` and `APP14`, PNG from `eXIf`, `iCCP` and XMP `iTXt` before the image data, and
WebP from `EXIF`, `ICCP` and `XMP `; a malformed block is left out and never fails the decode.

```typescript
import { orient, toSRGB } from "@sdxc/image/transform";

let photo = toSRGB(orient(jpeg.decode(request.body))); // upright, in sRGB
let bytes = await jpeg.encode(photo, { metadata: "keep" }).bytes();
```

`orient` applies all eight orientations and reports orientation 1 with its Exif rewritten to
match. `toSRGB` converts through the profile (matrix and curve profiles such as Display P3,
Adobe RGB and ProPhoto, gray, and lookup-table profiles) and drops `icc` from the header; an
image with no profile, or one already in sRGB, passes through as the same pixels. A CMYK JPEG
with an embedded CMYK profile is converted through it by the decoder itself.

Encoders write no metadata unless asked: `metadata: "keep"` copies an RGB profile and the Exif
block, with its GPS directory removed, from a `DecodedImage` source, so uploads lose their
location by default. `keptMetadata(info)`, `readExifOrientation(exif)` and `withoutExifGPS(exif)`
are exported for codec authors.

### Share the thread and cancel

`decode` and `encode` take `{ signal, budget }`. The work yields to the event loop every `budget`
milliseconds (default 8; `Infinity` runs to the end). Between slices it yields with
`scheduler.yield()` where the runtime has it, `setImmediate` on Node and Bun, and
`scheduler.wait(0)` (or `setTimeout(0)`) on Cloudflare Workers, so timers and other requests
run in between; browsers without `scheduler.yield()` use a `MessageChannel` message. Aborting fails every reader with code
`"aborted"` and the signal's reason as `cause`, and cancels the input stream, or the decode
feeding an encode.

### Limit the image size

Every decode, and every transform or resize, takes `maxPixels` (default `100_000_000`, 100
megapixels). A header, or an output size, past it fails every reader with code `"unsupported"`
and a message like `"40000×40000 exceeds maxPixels 100000000"` before any pixel buffer is
allocated, so a forged header cannot exhaust memory. `Infinity` lifts the limit; `probe` still
reports the size, and encoders ignore the option.

```typescript
let photo = await images.decode(request.body, { maxPixels: 25_000_000 }).image();
```

## API

### `Images`

The codecs an app reads, tried in the order given. Build one and share it.

- `new Images(codecs)`
- `find(bytes)`: the codec whose `sniff` claims the bytes, or `undefined`
- `byMimeType(type)`: the codec for a MIME type, ignoring case and parameters
- `probe(bytes)`: `Result<ImageInfo, ImageError>` from the header alone
- `decode(input, { signal?, budget?, maxPixels? })`: a `DecodedImage` from a `Uint8Array`, `ArrayBuffer`,
  `Blob`, `ReadableStream<Uint8Array>` or `AsyncIterable<Uint8Array>`; anything but bytes in
  memory is sniffed from its first 32 bytes, which the codec then reads again

Input no codec claims fails every reader with code `"format"` and format `"unknown"`.

### `DecodedImage` and `EncodedImage`

Both are classes, so `result instanceof DecodedImage` tells a decode from pixels in memory. Both
are `EventTarget`s, async iterable (each `for await` replays from the start) and async
disposable.

- `DecodedImage`: `info()`, `bands()` (a `ReadableStream<ImageBand>` replayed from the first row
  on every call) and `image()`; `for await` yields the bands. Errors reach every reader: the
  promises resolve to the `ImageError`, `bands()` and iteration error with it. Events: `header`
  (`ImageHeaderEvent`, `event.info`), `progress` (`ImageProgressEvent`, `event.rows` of
  `event.height`), `load` and `error` (`ImageErrorEvent`, `event.error`).
- `EncodedImage`: `stream()` (replayed from the first byte on every call), `bytes()` and
  `blob()`, a `Blob` typed with the codec's MIME type; `for await` yields the chunks. Events:
  `progress` (`ImageEncodeProgressEvent`, `event.bytes` written and `event.rows` of
  `event.height` read from the source, all of them for an `Image`), `load` and `error`. Errors
  reach every reader the same way, including a source that breaks the `Image` contract (a width
  or height that is not a positive integer, or `data` that is not a `Uint8ClampedArray` of
  `width * height * 4` bytes), which fails with code `"corrupt"` and a message naming the field.
- `decoded(image, { format?, alpha? })`: an `Image` already in memory as a `DecodedImage`.

### `ImageError`

An `Error` with the `format` of the codec that failed and a `code`:

| Code          | When                                                              |
| ------------- | ----------------------------------------------------------------- |
| `format`      | The bytes are not this format, or no registered codec claims them |
| `truncated`   | The file ends before the format says it should                    |
| `corrupt`     | A checksum, header, coded stream or `Image` to encode is invalid  |
| `unsupported` | A file, an option or an image past `maxPixels` the codec refuses  |
| `aborted`     | The caller's `signal` aborted; its reason is the `cause`          |

The message, and `cause` where there is one, carry the format's own detail.

### Types

- `Image`: `{ width; height; data: Uint8ClampedArray }`, straight RGBA, top row first: the layout
  of the web's [`ImageData`](https://developer.mozilla.org/en-US/docs/Web/API/ImageData)
- `ImageInfo`: `{ format; width; height; alpha; orientation?; metadata? }`, as the header
  declares
- `ImageBand`: `{ y; width; height; data }`, rows from `y` laid out like `Image.data`
- `ImageCodec<EncodeOptions, Decoded>`: `format`, `mimeType`, `extensions`, `sniff`, `probe`,
  `decode`, and `encode` on formats that write
- `ImageCodec.RunOptions`: `{ signal?; budget?; maxPixels? }`
- `AnyImageCodec`: a codec of any format, as `Images` holds it

### For codec authors

A codec's `decode` and `encode` return the package's readers around the codec's own work, which
gives every format the same replay, pause after the header, abort and error behavior:

```typescript
decode(input, options) {
	return new DecodedImage("toy", input, options, async (job) => {
		let slicer = createSlicer("toy", { signal: job.signal, budget: job.budget });
		// read job.input (or await job.bytes()), then:
		let resumed = await job.header(info, image); // pauses until a reader wants pixels
		if (isFailure(resumed)) return resumed; // aborted while paused
		job.rows(finishedRows); // after each unit; when slicer.due(pixels), await slicer.yield()
		return success(undefined); // or failure(new ImageError("toy", "corrupt", …))
	});
}
```

- `new DecodedImage(format, input, options, decoder)`: the decoder reads `job.input` or
  `job.bytes()`, whatever kind of input the caller passed, awaits `job.header(info, image)`,
  publishes finished rows with `job.rows(count)` and resolves to a `Result`. `job.header`
  resolves once a reader wants pixels, or to the failure that ended the decode, which the
  decoder returns. `job.signal` aborts on the caller's abort. Before allocating the image, check
  its size with `checkMaxPixels(format, width, height, job.maxPixels)` and return its failure.
  Events, iteration and disposal come with the class.
- `new EncodedImage({ format, mimeType }, source, options, encoder)`: the encoder reads
  `job.info()`, `job.bands()` or `job.image()` from the source and writes the file with
  `job.write(chunk)`. It runs only for a valid source: an `Image` is checked at once, a decode
  once its header arrives. A bare `format` string works too, leaving `blob()` untyped. A source
  with an `image()` method is read as a decode, so a `DecodedImage` from another installed copy
  of this package encodes too.
- `createSlicer(format, { signal?, budget?, pixelsPerMs? })`: after each unit of work call
  `due(pixels)`, and when it is true `await yield()`, returning its failure. A slice ends by the
  clock or, where the clock stands still as in workerd, by `budget * pixelsPerMs` pixels
  (default 20 000 per ms).

## `@sdxc/image/transform`

Operations that take an `Image` or a `DecodedImage` and return a `DecodedImage` at once, so they
nest, stream where they can, take `{ signal, budget }`, and fail through the readers: an option
out of range fails with code `"unsupported"`, a broken `Image` with `"corrupt"`, a failed source
with its own error.

```typescript
import { blur, flatten, sharpen, smartCrop, smartCropRegion } from "@sdxc/image/transform";

let card = sharpen(smartCrop(jpeg.decode(response.body), { aspect: 1200 / 630 }));
let backdrop = blur(card, { sigma: 12 });
let region = await smartCropRegion(photo, { aspect: 1 }); // Result<{ left, top, width, height }>
return new Response(jpeg.encode(flatten(logo, "#fff")).stream());
```

| Function                                            | Does                                                                    | Streams  |
| --------------------------------------------------- | ----------------------------------------------------------------------- | -------- |
| `crop({ left, top, width, height })`                | cuts a rectangle, reading only the rows it covers                       | yes      |
| `extend({ top, right, bottom, left, background })`  | pads with a color (transparent by default)                              | yes      |
| `rotate(angle)`                                     | turns clockwise by a multiple of 90°                                    | no       |
| `flip()` / `flop()`                                 | mirrors top to bottom / left to right                                   | no / yes |
| `orient()`                                          | applies the Exif orientation and resets it to 1                         | no       |
| `toSRGB({ profile? })`                              | converts through the ICC profile into sRGB                              | yes      |
| `trim({ threshold = 10, background? })`             | crops the border matching the top-left pixel or `background`            | no       |
| `smartCrop({ width, height } \| { aspect })`        | crops the window with the most edges, detail, saturation and skin tones | no       |
| `blur({ sigma })`                                   | Gaussian blur in premultiplied alpha                                    | yes      |
| `sharpen({ sigma = 1, amount = 1, threshold = 0 })` | unsharp mask, with no halo against transparency                         | yes      |
| `grayscale()`                                       | Rec. 709 luminance, computed in linear light                            | yes      |
| `modulate({ brightness, saturation, hue })`         | CSS's `brightness()`, `saturate()` and `hue-rotate()` in one matrix     | yes      |
| `contrast(amount)` / `gamma(value)` / `invert()`    | contrast around mid-gray, `v ** (1 / value)`, the negative              | yes      |
| `tint(color)` / `duotone(dark, light)`              | maps luminance onto black → color → white, or dark → light              | yes      |
| `normalize({ lower = 1, upper = 99 })`              | stretches those luma percentiles to black and white                     | no       |
| `flatten(background)`                               | composites onto a color, opaque when the color is                       | yes      |

Colors are `{ r, g, b, a? }` from 0 to 255 or CSS hex strings. Up to a sigma of 2 `blur` samples
the Gaussian exactly; above it three extended box filters match it within a few levels at the
same cost for any sigma. `smartCropRegion` returns the window `smartCrop` cuts, for a caller
that crops or resizes itself. Operations that do not stream read the whole source before their
first row; `rotate`, `flip` and `smartCrop` still report their size from the source's header.

## `@sdxc/image/resize`

`resize(source, options)` scales an `Image` or a `DecodedImage` and returns a `DecodedImage` at
once, so it nests with a decode, streams into an encoder band by band, and takes
`{ signal, budget }`. Source rows are filtered as they arrive, holding only the few the filter
needs.

```typescript
import { resize } from "@sdxc/image/resize";

let thumb = await resize(photo, { width: 420 }).image(); // the height keeps the aspect ratio
let card = resize(jpeg.decode(response.body), { width: 1200, height: 630, signal }); // cover
let bytes = await jpeg.encode(card, { quality: 86 }).bytes();
```

- `width`, `height`: positive integers. One alone keeps the aspect ratio; neither keeps the size,
  and an output the size of the source is the source unchanged.
- `fit`, with both: `"cover"` (default) fills them and crops the center, `"contain"` fits inside
  keeping the aspect ratio, `"fill"` stretches.
- `filter`: `"lanczos3"` (default, sharpest), `"mitchell"` (rings less), `"box"` (the exact
  average of the area each output pixel covers) or `"bilinear"` (softest and fastest).

Filtering happens in premultiplied alpha, so transparent pixels lend no dark fringe to an edge,
and taps past the image's edge repeat the edge pixel. Invalid options fail every reader with
code `"unsupported"`, an invalid `Image` with `"corrupt"`, and a failed source decode with its
own error; aborting the signal also aborts the decode feeding the resize. The types are
`ResizeOptions`, `FilterName` and `FitName`.

## `@sdxc/image/analyze`

Functions that read an `Image` or a `DecodedImage` and return data instead of pixels. Each takes
`{ signal, budget }`, yields between slices, and resolves to a `Result<T, ImageError>`: code
`"aborted"` when the signal aborts (cancelling the decode it reads), `"corrupt"` for an invalid
`Image`, `"unsupported"` for an option out of range, or the decode's own error.

```typescript
import {
	blurhash,
	dominantColor,
	palette,
	perceptualHash,
	hashDistance,
} from "@sdxc/image/analyze";

let decoding = jpeg.decode(request.body);
let accent = await dominantColor(decoding); // Result<{ r, g, b, share } | undefined>
let swatches = await palette(decoding, { colors: 6 }); // largest share first
let placeholder = await blurhash(decoding, { x: 4, y: 3 }); // Result<string>
let duplicate = hashDistance(stored, unwrap(await perceptualHash(decoding))) <= 8;
```

| Function                     | Returns                                        | Reads                                                                       |
| ---------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------- |
| `averageColor`               | `{ r, g, b, a }`, color weighted by alpha      | every pixel, band by band                                                   |
| `histogram`                  | 256 bins each of red, green, blue, alpha, luma | every pixel, band by band                                                   |
| `isOpaque`                   | `boolean`                                      | until the first non-opaque pixel, or none when the header declares no alpha |
| `palette({ colors = 5 })`    | `{ r, g, b, share }[]`, largest share first    | up to 65 536 pixels on an even grid                                         |
| `dominantColor`              | the largest of a five-color palette            | as `palette`                                                                |
| `blurhash({ x = 4, y = 3 })` | the BlurHash string                            | the whole image once decoded                                                |
| `thumbhash`                  | the ThumbHash bytes                            | every pixel, box-averaged to fit 100 × 100                                  |
| `perceptualHash`             | 64-bit pHash as 16 hex digits                  | every pixel, box-averaged to 32 × 32 luma                                   |

- `palette` clusters in Oklab with a weighted k-means seeded deterministically, so the same image
  always gives the same colors, and a small but distinct accent still gets its own. Transparent
  pixels are ignored.
- `blurhash` is character-for-character the `blurhash` package's `encode` on the same pixels, and
  about ten times faster. The reference sums each component column by column, so it reads the
  whole image; resize a large photo first, the hash cannot tell.
- `thumbhash` is byte-for-byte the `thumbhash` package's `rgbaToThumbHash` on the same pixels.
  An image larger than 100 × 100 is box-averaged to fit first, weighting color by alpha.
- `hashDistance(a, b)` counts the differing bits of two perceptual hashes: a resized or
  recompressed copy lands within a few, a different picture around 32. Transparent areas hash
  as white.

## Performance

The resize, analysis and transform entry points against pure-JavaScript libraries that do the
same work (pica's JavaScript resizer, jimp, image-js, the BlurHash and ThumbHash reference
encoders, Color Thief and node-vibrant) on generated photos and cards, with
[sharp](https://www.npmjs.com/package/sharp) (native libvips) as a reference. image-js resizes
without averaging, so its resize runs bicubic.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.2 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.2                                |   @sdxc/image | blurhash 2.0.5 | thumbhash 0.1.1 | sharp 0.35.6 resize + thumbhash (native) | colorthief 3.5.0 | node-vibrant 4.0.4 | sharp 0.35.6 `stats().dominant` (native) | sharp 0.35.6 `stats()` (native) |   image-q 4.0.0 | sharp 0.35.6 palette (libimagequant, native) | pica 10.0.3 (JS) |    jimp 2.3.1 | image-js 1.7.1 (bicubic) | sharp 0.35.6 `resize` (native) | sharp 0.35.6 (native) |
| ---------------------------------------- | ------------: | -------------: | --------------: | ---------------------------------------: | ---------------: | -----------------: | ---------------------------------------: | ------------------------------: | --------------: | -------------------------------------------: | ---------------: | ------------: | -----------------------: | -----------------------------: | --------------------: |
| blurhash 4×3, card 1200×630              |   11.0 (13.3) |  204.2 (229.1) |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |                       |
| thumbhash, 100×53                        |   0.15 (0.16) |                |     0.18 (0.22) |                                          |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |                       |
| thumbhash, card 1200×630                 |     2.7 (3.8) |                |                 |                                3.2 (6.1) |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |                       |
| palette 5 colors, card 1200×630          |   0.21 (0.25) |                |                 |                                          |        4.6 (5.7) |          1.4 (2.4) |                              11.1 (13.5) |                                 |                 |                                              |                  |               |                          |                                |                       |
| average color + histogram, card 1200×630 |     1.9 (2.4) |                |                 |                                          |                  |                    |                                          |                     12.9 (20.6) |                 |                                              |                  |               |                          |                                |                       |
| quantize photo 2400×1029                 | 302.2 (340.7) |                |                 |                                          |                  |                    |                                          |                                 | 3568.9 (3626.2) |                              3248.3 (3262.1) |                  |               |                          |                                |                       |
| quantize JPEG card 1200×630              |   88.4 (91.4) |                |                 |                                          |                  |                    |                                          |                                 |   901.6 (964.8) |                                173.4 (175.5) |                  |               |                          |                                |                       |
| quantize card RGBA 1200×630              |   28.3 (30.8) |                |                 |                                          |                  |                    |                                          |                                 |   560.6 (578.7) |                                  34.2 (35.2) |                  |               |                          |                                |                       |
| Resize card photo 1200×800 → 420×280     |     8.5 (9.1) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |        8.4 (9.0) |    9.1 (10.3) |              17.9 (19.2) |                      1.6 (2.3) |                       |
| Resize poster 4000×3000 → 2756×2067      | 134.4 (136.9) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |    147.2 (173.3) | 171.4 (174.8) |            864.6 (885.6) |                    19.1 (24.6) |                       |
| Resize upscale 600×400 → 1200×800        |   11.4 (12.4) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |      11.3 (12.1) |   12.2 (13.9) |            120.2 (125.7) |                      5.4 (6.9) |                       |
| blur σ 2, card 1200×630                  |   16.0 (16.8) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |   25.6 (27.0) |              60.1 (61.4) |                                |             2.4 (3.3) |
| blur σ 10, card 1200×630                 |   14.6 (16.9) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |  98.6 (101.3) |            170.0 (176.1) |                                |             4.7 (6.0) |
| sharpen σ 1, card 1200×630               |   19.8 (21.3) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |   19.6 (20.6) |                          |                                |           21.2 (24.9) |
| crop 600×400, card 1200×630              |   0.06 (0.10) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |   0.09 (0.36) |                2.3 (2.8) |                                |           0.15 (0.21) |
| rotate 90°, card 1200×630                |   0.38 (0.89) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |     1.2 (1.7) |                2.1 (2.6) |                                |           0.32 (0.76) |
| smartCrop 1:1, photo 3000×2000           |     3.7 (4.9) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |               |                          |                                |           15.4 (16.6) |
| modulate, card 1200×630                  |     2.3 (2.8) |                |                 |                                          |                  |                    |                                          |                                 |                 |                                              |                  |   63.6 (67.5) |                          |                                |             6.0 (7.0) |

| Node 26.15.0                             |   @sdxc/image | blurhash 2.0.5 | thumbhash 0.1.1 | colorthief 3.5.0 | node-vibrant 4.0.4 |     image-q 4.0.0 | pica 10.0.3 (JS) |    jimp 2.3.1 | image-js 1.7.1 (bicubic) |
| ---------------------------------------- | ------------: | -------------: | --------------: | ---------------: | -----------------: | ----------------: | ---------------: | ------------: | -----------------------: |
| blurhash 4×3, card 1200×630              |   16.2 (16.8) |  274.2 (295.8) |                 |                  |                    |                   |                  |               |                          |
| thumbhash, 100×53                        |   0.16 (0.19) |                |     0.19 (0.21) |                  |                    |                   |                  |               |                          |
| thumbhash, card 1200×630                 |     5.5 (5.9) |                |                 |                  |                    |                   |                  |               |                          |
| palette 5 colors, card 1200×630          |   0.41 (0.52) |                |                 |        5.1 (7.2) |          1.3 (1.5) |                   |                  |               |                          |
| average color + histogram, card 1200×630 |     2.4 (2.5) |                |                 |                  |                    |                   |                  |               |                          |
| quantize photo 2400×1029                 | 437.9 (545.2) |                |                 |                  |                    | 10537.9 (10925.9) |                  |               |                          |
| quantize JPEG card 1200×630              | 138.7 (161.8) |                |                 |                  |                    |    943.3 (2239.9) |                  |               |                          |
| quantize card RGBA 1200×630              |   46.8 (70.8) |                |                 |                  |                    |    780.9 (2189.6) |                  |               |                          |
| Resize card photo 1200×800 → 420×280     |   13.1 (14.5) |                |                 |                  |                    |                   |      11.9 (13.4) |   15.2 (16.9) |              34.8 (36.7) |
| Resize poster 4000×3000 → 2756×2067      | 210.3 (225.3) |                |                 |                  |                    |                   |    225.7 (338.6) | 245.9 (258.0) |          1689.7 (1762.5) |
| Resize upscale 600×400 → 1200×800        |   17.0 (20.5) |                |                 |                  |                    |                   |      16.1 (17.5) |   19.8 (24.4) |            228.6 (237.5) |
| blur σ 2, card 1200×630                  |   25.7 (28.7) |                |                 |                  |                    |                   |                  |   35.3 (37.0) |              71.1 (78.7) |
| blur σ 10, card 1200×630                 |   21.5 (24.1) |                |                 |                  |                    |                   |                  | 139.3 (231.6) |            219.4 (246.0) |
| sharpen σ 1, card 1200×630               |   24.1 (25.0) |                |                 |                  |                    |                   |                  |   23.6 (30.0) |                          |
| crop 600×400, card 1200×630              |   0.06 (0.12) |                |                 |                  |                    |                   |                  |   0.11 (0.21) |                3.2 (4.1) |
| rotate 90°, card 1200×630                |    0.90 (1.2) |                |                 |                  |                    |                   |                  |    8.9 (11.6) |                3.4 (4.3) |
| smartCrop 1:1, photo 3000×2000           |     6.8 (8.8) |                |                 |                  |                    |                   |                  |               |                          |
| modulate, card 1200×630                  |     4.5 (5.0) |                |                 |                  |                    |                   |                  |   72.6 (76.8) |                          |

| File size                   | @sdxc/image | image-q 4.0.0 | sharp 0.35.6 palette (libimagequant, native) |
| --------------------------- | ----------: | ------------: | -------------------------------------------: |
| quantize photo 2400×1029    |      985 KB |        884 KB |                                       790 KB |
| quantize JPEG card 1200×630 |      349 KB |        338 KB |                                       329 KB |
| quantize card RGBA 1200×630 |       21 KB |         23 KB |                                        18 KB |

<!-- bench:end -->

## Pattern: Accept an Upload in Any Registered Format

```typescript
import { Images, ImageError } from "@sdxc/image";
import { png } from "@sdxc/png";
import { failure, isFailure } from "@sdxc/result";

let images = new Images([png]);

export async function readUpload(file: File) {
	let controller = new AbortController();
	let decoding = images.decode(file.stream(), { signal: controller.signal });
	let info = await decoding.info(); // the decode pauses here until pixels are read
	if (isFailure(info)) return info;
	if (info.data.width * info.data.height > 4096 * 4096) {
		controller.abort();
		return failure(new ImageError(info.data.format, "unsupported", "The image is too large"));
	}
	return await decoding.image();
}
```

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
