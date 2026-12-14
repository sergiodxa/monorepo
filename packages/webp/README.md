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

The root entry point exports the `webp` codec object; each of its functions is also its own entry
point, which loads only the modules that function needs, so `@sdxc/webp/decode` carries neither
encoder:

| Entry point         | Exports                  |
| ------------------- | ------------------------ |
| `@sdxc/webp`        | `webp`, and `WebP` types |
| `@sdxc/webp/decode` | `decode`                 |
| `@sdxc/webp/encode` | `encode`                 |
| `@sdxc/webp/probe`  | `probe`                  |
| `@sdxc/webp/sniff`  | `sniff`                  |

Import a subpath when the code needs one function of WebP, and `webp` when it picks a format at
run time or registers codecs with `@sdxc/image`.

### Decode a file

```typescript
import { isFailure } from "@sdxc/result";
import { decode } from "@sdxc/webp/decode";

let artwork = await decode(bytes).image();
if (isFailure(artwork)) return new Response(artwork.error.message, { status: 422 });
artwork.data.data; // Uint8ClampedArray, straight RGBA, top row first
artwork.data.animated; // true when this is the first frame of an animation
```

### Decode a stream, row by row

```typescript
import { decode } from "@sdxc/webp/decode";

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
import { encode } from "@sdxc/webp/encode";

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
import { probe } from "@sdxc/webp/probe";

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

From `@sdxc/webp/decode`. `options` is
`{ signal?: AbortSignal; budget?: number; maxPixels?: number }`. The readers are `info()`, `bands()`
and `image()`; none of them rejects. A canvas or bitstream larger than `maxPixels` (default
`100_000_000`; `Infinity` lifts it) fails before the image is allocated.

Reads simple and extended (`VP8X`) files: VP8L lossless with every transform, color cache and
per-block prefix codes; VP8 lossy with segments and both loop filters; and `ALPH` alpha, raw or
compressed, with any of its filters. Pixels match libwebp's default decode. An animation returns its
first frame on a transparent canvas of the animation's size, with `animated: true`. ICC, Exif and
XMP chunks are read past.

Fails with `"format"` for bytes that are not a RIFF `WEBP` file, `"truncated"` for a file or
bitstream cut short, `"corrupt"` for an invalid container, header or bitstream, and `"unsupported"`
for a canvas over `maxPixels` or 2²⁸ pixels.

### `encode(input: Image | DecodedImage, options?): EncodedImage`

From `@sdxc/webp/encode`. `options` is
`{ quality?: number; lossless?: boolean; effort?: number; alphaQuality?: number; metadata?: "strip" | "keep"; signal?: AbortSignal; budget?: number }`.
The readers are `bytes()`, `stream()` and `blob()` (typed `image/webp`); none of them rejects. Fails
with `"unsupported"` for an image wider or taller than 16383 pixels or an option outside its
values, and with `"corrupt"` for an `Image` whose data does not match its size.

### `probe(bytes: Uint8Array): Result<ImageInfo, ImageError>`

From `@sdxc/webp/probe`. Width, height and alpha from the first chunk alone: the `VP8X` canvas, or
the `VP8 ` or `VP8L` header.

### `sniff(bytes: Uint8Array): boolean`

From `@sdxc/webp/sniff`. Whether the bytes start with `RIFF`, a size, and `WEBP`.

### `webp`

From `@sdxc/webp`. The `ImageCodec` for `@sdxc/image`: `format: "webp"`, `mimeType: "image/webp"`,
extension `webp`, and the four functions above.

### Types

- `WebP.Image`: `Image` plus `animated: boolean`
- `WebP.EncodeOptions`: the options `encode` takes
- `WebP.Codec`: the type of `webp`

All come from `@sdxc/webp`.

## Pattern: Draw WebP Artwork into a PNG

Decode the artwork a site already serves, then hand the pixels to any encoder that takes an `Image`.

```typescript
import { encode } from "@sdxc/png/encode";
import { decode } from "@sdxc/webp/decode";

let response = await fetch("https://example.com/artwork.webp");
let artwork = decode(response.body);

let png = await encode(artwork).bytes(); // encodes rows as they decode, no conversion
```

## Performance

Decoding files `cwebp` wrote, against the pure-JavaScript WebP decoders on npm and native
libwebp through `WebPDecodeRGBA`, which runs the same in either runtime and is timed once. Every
library's pixels are checked against this package's, which match `dwebp`, and a dash marks a
library that fails on the file or returns different pixels. The default 8 ms budget costs no
measurable time against `budget: Infinity`, and a stream in 64 KiB chunks decodes as fast as the
same bytes passed whole.

Encoding the blog's 1200 × 630 social card and a 2400 × 1029 photo, lossy at quality 80 and
lossless, each library at its default effort, against the pure-JavaScript encoders on npm,
libwebp compiled to WebAssembly (`@jsquash/webp`), sharp, and native libwebp through
`WebPEncodeRGBA`. Every file is checked to decode before it is timed. At quality 80 the files
match libwebp's in size and fidelity, with an RGB PSNR of 39.99 dB on the card and 39.10 dB on
the photo against libwebp's 40.44 and 39.23; ts-webp's files are twice the size at 39.04 and
35.90 dB. The cases are in `bench/cases.ts`; regenerate the tables with `bun run bench:images`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.2 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| File                                   | Runtime      |      @sdxc/webp | @stacksjs/ts-webp 0.1.7 | libwebpjs 0.2.0 | libwebp 1.6.0 (C) | slim-webp-enc 1.4.0 | picowebpjs 1.0.0 | @jsquash/webp 1.5.0 (WebAssembly) | sharp 0.35.6 (libvips, native) |
| -------------------------------------- | ------------ | --------------: | ----------------------: | --------------: | ----------------: | ------------------: | ---------------: | --------------------------------: | -----------------------------: |
| Lossy, 2400 × 1029                     | Bun 1.4.2    |     51.0 (53.6) |           108.0 (111.8) |   101.9 (119.5) |       17.7 (18.5) |                     |                  |                                   |                                |
| Lossy, 2400 × 1029                     | Node 26.15.0 |     51.4 (60.9) |           132.3 (146.0) |   239.4 (251.7) |                   |                     |                  |                                   |                                |
| Lossy, 720 × 1200                      | Bun 1.4.2    |     21.3 (24.5) |             47.2 (52.6) |     40.7 (43.2) |         8.1 (8.7) |                     |                  |                                   |                                |
| Lossy, 720 × 1200                      | Node 26.15.0 |     20.8 (22.6) |             57.1 (58.8) |     94.6 (99.4) |                   |                     |                  |                                   |                                |
| Lossy with alpha, 480                  | Bun 1.4.2    |       4.0 (5.1) |              8.5 (10.0) |               – |         1.3 (1.5) |                     |                  |                                   |                                |
| Lossy with alpha, 480                  | Node 26.15.0 |       4.1 (4.6) |               9.1 (9.6) |               – |                   |                     |                  |                                   |                                |
| Lossy with lossless alpha, 480 (cwebp) | Bun 1.4.2    |       3.8 (4.7) |               7.8 (9.1) |               – |         1.1 (1.3) |                     |                  |                                   |                                |
| Lossy with lossless alpha, 480 (cwebp) | Node 26.15.0 |       4.1 (4.7) |              9.6 (11.4) |               – |                   |                     |                  |                                   |                                |
| Lossless, 720 × 1200 (cwebp)           | Bun 1.4.2    |     15.3 (16.7) |                       – |     60.3 (68.8) |       11.6 (12.6) |                     |                  |                                   |                                |
| Lossless, 720 × 1200 (cwebp)           | Node 26.15.0 |     18.9 (19.6) |                       – |   174.1 (185.2) |                   |                     |                  |                                   |                                |
| Encode q80, card 1200 × 630            | Bun 1.4.2    |     83.9 (85.8) |             27.3 (28.6) |                 |       26.1 (27.6) |       166.3 (231.8) |    530.7 (561.2) |                       34.6 (36.2) |                    27.3 (28.8) |
| Encode q80, card 1200 × 630            | Node 26.15.0 |    86.9 (104.0) |             28.9 (30.2) |                 |                   |       167.2 (266.3) |    473.0 (489.5) |                       31.0 (33.1) |                    23.7 (26.4) |
| Encode q80, photo 2400 × 1029          | Bun 1.4.2    |   459.9 (476.6) |           130.5 (154.3) |                 |     142.1 (152.9) |      967.4 (1212.6) |  2125.2 (2190.2) |                     181.1 (224.4) |                  135.9 (143.1) |
| Encode q80, photo 2400 × 1029          | Node 26.15.0 |   426.2 (443.9) |           148.0 (156.4) |                 |                   |      922.7 (1029.7) |  1834.6 (1864.5) |                     157.8 (163.9) |                  124.6 (132.0) |
| Encode lossless, card 1200 × 630       | Bun 1.4.2    |   208.2 (245.2) |             12.1 (14.6) |                 |     144.4 (161.4) |                     |                  |                     162.3 (165.4) |                  143.5 (173.5) |
| Encode lossless, card 1200 × 630       | Node 26.15.0 |   314.1 (335.6) |             16.5 (31.8) |                 |                   |                     |                  |                     169.2 (186.8) |                  148.8 (155.0) |
| Encode lossless, photo 2400 × 1029     | Bun 1.4.2    |  933.8 (1037.4) |             80.5 (85.4) |                 |     716.3 (733.9) |                     |                  |                     797.6 (857.9) |                  787.4 (806.9) |
| Encode lossless, photo 2400 × 1029     | Node 26.15.0 | 1291.9 (1361.3) |           137.0 (207.2) |                 |                   |                     |                  |                     853.4 (873.1) |                  881.7 (925.8) |

| File size                          | @sdxc/webp | @stacksjs/ts-webp 0.1.7 | slim-webp-enc 1.4.0 | picowebpjs 1.0.0 | @jsquash/webp 1.5.0 (WebAssembly) | sharp 0.35.6 (libvips, native) |
| ---------------------------------- | ---------: | ----------------------: | ------------------: | ---------------: | --------------------------------: | -----------------------------: |
| Encode q80, card 1200 × 630        |      43 KB |                   87 KB |               56 KB |            48 KB |                             44 KB |                          44 KB |
| Encode q80, photo 2400 × 1029      |     336 KB |                  611 KB |              374 KB |           337 KB |                            337 KB |                         337 KB |
| Encode lossless, card 1200 × 630   |     229 KB |                  243 KB |                     |                  |                            228 KB |                         227 KB |
| Encode lossless, photo 2400 × 1029 |    2.70 MB |                 2.85 MB |                     |                  |                           2.68 MB |                        2.68 MB |

<!-- bench:end -->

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
