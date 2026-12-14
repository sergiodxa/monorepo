# @sdxc/webp

WebP decoder and encoder for lossy, lossless and alpha images in TypeScript, with no WebAssembly.
It decodes and encodes in time slices that leave the thread free between them, and reads lossy
files row by row as their bytes arrive.

## Installation

```sh
npm add @sdxc/webp
```

Pixels and errors are the shared types of [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image),
and decode failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result);
both install alongside. It runs in Workers, Bun, Node and the browser.

## Usage

### Decode a file

```typescript
import { decode } from "@sdxc/webp";
import { isFailure } from "@sdxc/result";

let artwork = await decode(bytes).image();
if (isFailure(artwork)) return new Response(artwork.error.message, { status: 422 });
artwork.data.data; // Uint8ClampedArray, straight RGBA, top row first
artwork.data.animated; // true when this is the first frame of an animation
```

### Decode a stream, row by row

```typescript
let decoded = decode(response.body, { signal: request.signal });
let info = await decoded.info(); // as soon as the header arrives
for await (let band of decoded.bands()) draw(band.y, band.data); // a macroblock row at a time
```

`decode` takes the bytes or a stream of them and returns readers at once; each reader can be
called any number of times. A lossy image publishes its rows as each macroblock row is decoded
and filtered, waiting for bytes in between; a lossless image or an animation publishes every row
when its last pixel is done. The work runs in slices of `budget` milliseconds (default 8) and
yields between them; `budget: Infinity` runs to the end. Aborting `signal` stops the work at the
next row, fails every reader with the `aborted` code and cancels the input stream.

### Encode a file

```typescript
import { encode } from "@sdxc/webp";

let photo = await encode(image, { quality: 80 }).bytes(); // Result<Uint8Array>
let exact = await encode(image, { lossless: true }).bytes();
return new Response(encode(image).stream(), {
	headers: { "Content-Type": "image/webp" },
});
```

`encode` takes an `Image` or a `DecodedImage` and returns its readers at once: `bytes()`, `stream()`
and `blob()`, each callable any number of times. By default it writes a lossy VP8 file at `quality`
80 (0 smallest to 100 closest): each macroblock's prediction modes are chosen by rate and
distortion, busier areas take a coarser quantizer, and an alpha channel is stored losslessly in an
`ALPH` chunk, or with fewer levels at an `alphaQuality` below 100. `lossless: true` writes a VP8L
file that decodes to exactly the pixels given, choosing its transforms per image: color indexing for
256 colors or fewer, else subtract-green, a predictor chosen per block and cross-color, then LZ77, a
color cache and, from `effort: 4`, prefix codes chosen per region. `effort` runs from 0 (fastest) to
6 (smallest) in either mode, 4 by default. `metadata: "keep"` copies a `DecodedImage`'s RGB ICC
profile and its Exif, GPS removed, into `ICCP` and `EXIF` chunks; by default both are stripped. The
work runs in `budget`-millisecond slices like `decode`, and `signal` aborts it.

### Read the size without decoding

```typescript
import { probe } from "@sdxc/webp";

let info = probe(bytes); // Result<{ format: "webp", width, height, alpha }, ImageError>
```

### Register WebP with other formats

```typescript
import { Images } from "@sdxc/image";
import { png } from "@sdxc/png";
import { webp } from "@sdxc/webp";

let images = new Images([png, webp]);
let image = await images.decode(bytes).image(); // whichever format the bytes are
```

## API

### `decode(input: Uint8Array | ReadableStream<Uint8Array>, options?): DecodedImage<WebP.Image>`

`options` is `{ signal?: AbortSignal; budget?: number; maxPixels?: number }`. The readers are
`info()`, `bands()` and `image()`; none of them rejects. A canvas or bitstream larger than
`maxPixels` (default `100_000_000`; `Infinity` lifts it) fails before the image is allocated.

Reads simple and extended (`VP8X`) files: VP8L lossless with every transform, color cache and
per-block prefix codes; VP8 lossy with segments and both loop filters; and `ALPH` alpha, raw or
compressed, with any of its filters. Pixels match libwebp's default decode. An animation returns its
first frame on a transparent canvas of the animation's size, with `animated: true`. ICC, Exif and
XMP chunks are read past.

Fails with `"format"` for bytes that are not a RIFF `WEBP` file, `"truncated"` for a file or
bitstream cut short, `"corrupt"` for an invalid container, header or bitstream, and `"unsupported"`
for a canvas over `maxPixels` or 2²⁸ pixels.

### `encode(input: Image | DecodedImage, options?): EncodedImage`

`options` is
`{ quality?: number; lossless?: boolean; effort?: number; alphaQuality?: number; metadata?: "strip" | "keep"; signal?: AbortSignal; budget?: number }`.
The readers are `bytes()`, `stream()` and `blob()` (typed `image/webp`); none of them rejects. Fails
with `"unsupported"` for an image wider or taller than 16383 pixels or an option outside its
values, and with `"corrupt"` for an `Image` whose data does not match its size.

### `probe(bytes: Uint8Array): Result<ImageInfo, ImageError>`

Width, height and alpha from the first chunk alone: the `VP8X` canvas, or the `VP8 ` or `VP8L`
header.

### `sniff(bytes: Uint8Array): boolean`

Whether the bytes start with `RIFF`, a size, and `WEBP`.

### `webp`

The `ImageCodec` for `@sdxc/image`: `format: "webp"`, `mimeType: "image/webp"`, extension `webp`,
and the four functions above.

### Types

- `WebP.Image`: `Image` plus `animated: boolean`
- `WebP.EncodeOptions`: the options `encode` takes
- `WebP.Codec`: the type of `webp`

## Pattern: Draw WebP Artwork into a PNG

Decode the artwork a site already serves, then hand the pixels to any encoder that takes an `Image`.

```typescript
import { encode } from "@sdxc/png";
import { decode } from "@sdxc/webp";

let response = await fetch("https://example.com/artwork.webp");
let artwork = decode(response.body);

let png = await encode(artwork).bytes(); // encodes rows as they decode, no conversion
```

## Performance

Median milliseconds per decode on an Apple M5, of files `cwebp` wrote; every library's pixels
were checked against `dwebp` first, and a dash marks a library that fails on the file or returns
different pixels.

| File                  | Runtime | @sdxc/webp | @stacksjs/ts-webp | libwebpjs | libwebp 1.6 (C) |
| --------------------- | ------- | ---------: | ----------------: | --------: | --------------: |
| Lossy, 2400 × 1029    | Bun 1.4 |       47.4 |             102.6 |      99.4 |            17.9 |
| Lossy, 2400 × 1029    | Node 26 |       51.4 |             135.3 |     245.4 |                 |
| Lossy, 720 × 1200     | Bun 1.4 |       18.7 |              43.9 |      35.2 |             7.9 |
| Lossy, 720 × 1200     | Node 26 |       21.2 |              54.9 |      98.6 |                 |
| Lossy with alpha, 480 | Bun 1.4 |        3.6 |               7.6 |         – |             1.2 |
| Lossy with alpha, 480 | Node 26 |        3.9 |               9.4 |         – |                 |
| Lossless, 720 × 1200  | Bun 1.4 |       14.1 |                 – |      60.8 |            11.4 |
| Lossless, 720 × 1200  | Node 26 |       17.0 |                 – |     177.9 |                 |

libwebp is the native library through `WebPDecodeRGBA`, with its NEON code. The default 8 ms
budget costs no measurable time against `budget: Infinity`, and a stream in 64 KiB chunks
decodes as fast as the same bytes passed whole. `bench/decode.bench.ts` runs the JavaScript
comparison with `vp test bench`.

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/webp": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
