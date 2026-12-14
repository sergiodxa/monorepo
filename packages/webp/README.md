# @sdxc/webp

WebP decoder and encoder for lossy, lossless and alpha images in TypeScript, with no WebAssembly.

## Installation

```sh
npm add @sdxc/webp
```

Pixels and errors are the shared types of [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image),
and failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result); both
install alongside, as does `@sdxc/threads`, which runs large jobs on a thread. It runs in Workers,
Bun, Node and the browser.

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

### Encode pixels

```typescript
import { encode } from "@sdxc/webp/encode";

let image = { width, height, data: new Uint8ClampedArray(width * height * 4) }; // straight RGBA
let photo = encode(image, { quality: 80 }); // lossy, the default
let exact = encode(image, { lossless: true });

return new Response(photo.stream(), { headers: { "content-type": "image/webp" } });
// or: let bytes = await exact.bytes(); // Result<Uint8Array, ImageError>
```

### Decode a file

```typescript
import { isFailure } from "@sdxc/result";
import { decode } from "@sdxc/webp/decode";

let artwork = await decode(bytes).image();
if (isFailure(artwork)) return new Response(artwork.error.message, { status: 422 });
artwork.data.data; // Uint8ClampedArray, straight RGBA, top row first
artwork.data.animated; // true when this is the first frame of an animation
```

### Decode as the bytes arrive

`decode` takes a `ReadableStream`, a `Blob`, an `ArrayBuffer` or an async iterable as well as
bytes. A lossy image's rows reach `bands()` 16 at a time as their bytes arrive.

```typescript
import { decode } from "@sdxc/webp/decode";

let decoded = decode(file.stream(), { signal: AbortSignal.timeout(5000) });
let info = await decoded.info(); // Result<ImageInfo, ImageError>, from the first chunk
for await (let band of decoded.bands()) draw(band); // rows band.y to band.y + band.height
```

### Read the header without decoding

```typescript
import { probe } from "@sdxc/webp/probe";
import { sniff } from "@sdxc/webp/sniff";

if (sniff(bytes)) {
	let info = probe(bytes); // Result<{ format: "webp", width, height, alpha }, ImageError>
}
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

### `decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage<WebP.Image>`

From `@sdxc/webp/decode`. Readers over the image as straight RGBA, from a `Uint8Array`,
`ArrayBuffer`, `Blob`, `ReadableStream<Uint8Array>` or `AsyncIterable<Uint8Array>`. Pixels match
libwebp's default decode.

- Reads simple and extended (`VP8X`) files, lossy (VP8), lossless (VP8L) and `ALPH` alpha
- Covers every VP8L transform, the color cache and per-block prefix codes, VP8 segments and both
  loop filters, and raw or compressed alpha with any filter
- Publishes a lossy image's rows 16 at a time as its bytes arrive, a lossless image's at the end
- Decodes an animation's first frame onto a transparent canvas of the animation's size, with
  `animated: true`
- Reports the ICC profile, Exif with its orientation, and XMP in `info().metadata`; Exif and XMP
  stored after the image are added when a stream reaches them

### `encode(input: Image | DecodedImage, options?: WebP.EncodeOptions & ImageCodec.RunOptions): EncodedImage`

From `@sdxc/webp/encode`. Readers over a lossy VP8 file by default, or a lossless VP8L file. A
`DecodedImage` is read whole before encoding starts.

- `options.quality`: 0 (smallest) to 100 (closest), default `80`; busier areas of a lossy image
  take a coarser quantizer
- `options.lossless`: `true` writes a file that decodes to exactly the pixels given, RGB under
  transparent pixels included; default `false`
- `options.effort`: an integer from 0 (fastest) to 6 (smallest), default `4`, in either mode
- `options.alphaQuality`: 0 to 100, default `100`; below 100 a lossy file keeps fewer alpha levels
  (2 at 0), with fully transparent and opaque pixels exact
- `options.metadata`: `"keep"` copies an RGB ICC profile and the Exif block, without its GPS
  directory, from a `DecodedImage`; `"strip"` (default) writes neither
- `options.signal`, `options.budget`, `options.thread`: see [Run options](#run-options)

A lossy file stores alpha in an `ALPH` chunk. A lossless file uses a palette for 256 colors or
fewer, else subtract-green, per-block predictors and cross-color, with LZ77 and a color cache.

Nothing throws. An `Image` whose `data` is not `width * height * 4` bytes fails the readers with
`"corrupt"`; a side over 16383 pixels or an invalid option fails them with `"unsupported"`, naming
it.

### `probe(bytes: Uint8Array): Result<ImageInfo, ImageError>`

From `@sdxc/webp/probe`. `width`, `height` and `alpha` from the first chunk alone: the `VP8X`
canvas, or the `VP8 ` or `VP8L` header, so the first few dozen bytes of a download are enough.

### `sniff(bytes: Uint8Array): boolean`

From `@sdxc/webp/sniff`. Whether the bytes start with `RIFF`, a size, and `WEBP`, the check
`Images` runs to pick this codec.

### `webp: WebP.Codec`

From `@sdxc/webp`. The `ImageCodec` for `@sdxc/image`'s `Images`: `format: "webp"`,
`mimeType: "image/webp"`, `extensions: ["webp"]`, and `sniff`, `probe`, `decode` and `encode` as
above. Its `encode` is always present, so `webp.encode(image)` needs no check.

### Readers

`decode` returns a `DecodedImage` and `encode` an `EncodedImage`, both documented in
[`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image). Work starts on the first reader call,
and every reader can be called any number of times.

- `DecodedImage`: `info()`, `bands()` (a `ReadableStream<ImageBand>`) and `image()`
- `EncodedImage`: `bytes()`, `blob()` (typed `image/webp`) and `stream()`

Every promise resolves to a `Result`, so none rejects; `stream()` and `bands()` error instead.

### Run options

`ImageCodec.RunOptions` from `@sdxc/image`, taken by `decode` and `encode`:

- `signal`: an `AbortSignal` that stops the work at the next row, fails every reader with
  `"aborted"` and cancels the input stream
- `budget`: milliseconds of work between yields to the event loop, default `8`; `Infinity` runs to
  the end
- `maxPixels`: the largest canvas `decode` allocates, default `100_000_000`; a larger header fails
  with `"unsupported"`, and `Infinity` lifts it up to the decoder's own 2²⁸ pixels
- `thread`: `false` runs here, in slices; `true` on the shared pool of
  [`@sdxc/threads`](https://www.npmjs.com/package/@sdxc/threads); a `Pool` on that pool. Unset, a
  decode of 0.1 megapixels or more and an encode of 32 768 pixels (181 × 181) or more run on a
  thread where the runtime has threads

On a thread the same decoder and encoder run unsliced, and rows, events, aborts and errors reach
the readers as they do inline, so the calling thread stays free:

```typescript
import { Pool } from "@sdxc/threads";

let icon = encode(small, { thread: true }); // always on the shared pool
let preview = decode(bytes, { thread: false }); // always here, in slices
let poster = encode(image, { lossless: true, thread: new Pool({ size: 2 }) }); // a pool of your own
```

A bundle keeps the threads only when it splits dynamic imports into chunks (`bun build
--splitting`, esbuild `--splitting`, Vite), since a thread loads the codec's handler file by its
URL. In a single-file bundle, and on Cloudflare Workers, every job runs inline. An extended file
streamed with its Exif or XMP after the image decodes inline, so its header gains them at the end.

### Errors

Every reader resolves to a `Result` whose failure is an `ImageError` with `format: "webp"` and a
`code`. The message names the chunk or field at fault.

| Code          | When                                                                                   |
| ------------- | -------------------------------------------------------------------------------------- |
| `format`      | The bytes are not a RIFF `WEBP` file                                                   |
| `truncated`   | The file or a bitstream ends before the size it declares                               |
| `corrupt`     | An invalid container, header or bitstream, or an `Image` to encode with the wrong size |
| `unsupported` | A VP8 interframe, a canvas over `maxPixels`, a side over 16383 to encode, or an option |
| `aborted`     | The caller's `signal` aborted; its reason is the `cause`                               |

### Types

- `WebP.Image`: `Image` plus `animated: boolean`
- `WebP.EncodeOptions`: the `encode` options above, without `signal`, `budget` and `thread`
- `WebP.Codec`: the type of `webp`

All come from `@sdxc/webp`; `Image`, `ImageInfo`, `ImageBand` and `ImageError` come from
`@sdxc/image`.

## Pattern: Convert Uploads to WebP

`Images` decodes whichever format arrives, `orient` turns a camera photo upright, and the WebP
goes back as the response. Reading `info()` first answers a bad file with a status code.

```typescript
import { Images } from "@sdxc/image";
import { orient } from "@sdxc/image/transform";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";
import { webp } from "@sdxc/webp";

let images = new Images([jpeg, png, webp]);

async function toWebP(request: Request): Promise<Response> {
	if (!request.body) return new Response("Send an image", { status: 400 });

	let upload = images.decode(request.body, { signal: request.signal, maxPixels: 25_000_000 });
	let info = await upload.info();
	if (isFailure(info)) return new Response(info.error.message, { status: 415 });

	let file = await webp.encode(orient(upload), { quality: 80 }).blob(); // typed image/webp
	if (isFailure(file)) return new Response(file.error.message, { status: 422 });
	return new Response(file.data);
}
```

## Pattern: Choose Lossless or Lossy, and the Effort

Lossless suits screenshots, diagrams and pixel art; lossy suits photos. When the content is
unknown, encode both at a fast effort and keep the smaller.

- `effort: 0` encodes fastest, for a larger file
- `effort: 6` spends the most time for the smallest file, worth it for assets encoded once

```typescript
import type { Image } from "@sdxc/image";

import { isFailure } from "@sdxc/result";
import { encode } from "@sdxc/webp/encode";

async function smallest(image: Image) {
	let [lossless, lossy] = await Promise.all([
		encode(image, { lossless: true, effort: 2 }).bytes(),
		encode(image, { quality: 82, effort: 2 }).bytes(),
	]);
	if (isFailure(lossless)) return lossy;
	if (isFailure(lossy)) return lossless;
	return lossless.data.length <= lossy.data.length * 1.1 ? lossless : lossy; // favor exact
}
```

## Pattern: Transparent Images with a Smaller Alpha Plane

A lossy file stores alpha losslessly by default. For a soft shadow or a feathered cutout,
`alphaQuality` keeps fewer levels in the semi-transparent edge, while fully transparent and
opaque pixels stay exact.

```typescript
import type { Image } from "@sdxc/image";

import { encode } from "@sdxc/webp/encode";

function sticker(cutout: Image) {
	return encode(cutout, { quality: 85, alphaQuality: 60 });
}

function logo(mark: Image) {
	return encode(mark, { lossless: true }); // hard edges and few colors: exact and small
}
```

## Pattern: A Thumbnail While the Original Downloads

The decode reads the response body as it arrives and `resize` filters rows as they decode, so
the thumbnail is ready as the last byte lands. A lossy original streams; a lossless one resizes at
the end.

```typescript
import { resize } from "@sdxc/image/resize";
import { isFailure } from "@sdxc/result";
import { decode } from "@sdxc/webp/decode";
import { encode } from "@sdxc/webp/encode";

async function thumbnail(url: string, signal: AbortSignal) {
	let response = await fetch(url, { signal });
	if (!response.ok || !response.body) return null;

	let original = decode(response.body, { signal, maxPixels: 40_000_000 });
	let small = resize(original, { width: 320, height: 320, fit: "cover", signal });
	let bytes = await encode(small, { quality: 75 }).bytes();
	if (isFailure(bytes)) return null; // the source's own error: "format", "truncated", …
	return bytes.data;
}
```

## Pattern: A Still Poster for an Animated WebP

`decode` returns an animation's first frame and sets `animated`, so a gallery can serve the
original for playback and a still image for previews and reduced-motion visitors.

```typescript
import { isFailure } from "@sdxc/result";
import { decode } from "@sdxc/webp/decode";
import { encode } from "@sdxc/webp/encode";

async function poster(bytes: Uint8Array) {
	let frame = await decode(bytes).image();
	if (isFailure(frame)) return frame;
	if (!frame.data.animated) return { animated: false, poster: bytes };

	let still = await encode(frame.data, { quality: 80 }).bytes();
	if (isFailure(still)) return still;
	return { animated: true, poster: still.data };
}
```

## Pattern: Pick a Decoder by Sniffing

The `sniff` entry points load nothing but the signature check, so a router that knows its formats
loads only the decoder each file needs.

```typescript
import { decode as decodePNG } from "@sdxc/png/decode";
import { sniff as isPNG } from "@sdxc/png/sniff";
import { decode as decodeWebP } from "@sdxc/webp/decode";
import { sniff as isWebP } from "@sdxc/webp/sniff";

function decodeArtwork(bytes: Uint8Array) {
	if (isWebP(bytes)) return decodeWebP(bytes);
	if (isPNG(bytes)) return decodePNG(bytes);
	return null; // neither: answer 415
}
```

## Pattern: Serve WebP to Browsers That Accept It

Encode WebP when the request's `Accept` header lists it, and JPEG otherwise. `Vary: Accept` keeps
a shared cache from handing one browser's format to another.

```typescript
import type { Image } from "@sdxc/image";

import { jpeg } from "@sdxc/jpeg";
import { webp } from "@sdxc/webp";

function negotiate(request: Request, image: Image): Response {
	let accepts = request.headers.get("accept")?.includes("image/webp") ?? false;
	let file = accepts ? webp.encode(image, { quality: 80 }) : jpeg.encode(image, { quality: 85 });
	return new Response(file.stream(), {
		headers: {
			"content-type": accepts ? "image/webp" : "image/jpeg",
			"cache-control": "public, max-age=86400",
			vary: "accept",
		},
	});
}
```

## Pattern: Keep the Color Profile Without the Location

Encoders strip metadata by default. `metadata: "keep"` copies an RGB ICC profile and the Exif
block, minus its GPS directory, from the decode it encodes.

```typescript
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { webp } from "@sdxc/webp";

let images = new Images([jpeg, webp]);

function reencode(photo: Blob) {
	return webp.encode(images.decode(photo), { quality: 85, metadata: "keep" });
}
```

## Performance

Decoding files `cwebp` wrote, against the pure-JavaScript WebP decoders on npm and native
libwebp's `WebPDecodeRGBA`, timed once as it runs the same in both runtimes. A dash marks a
library that fails on the file or whose pixels differ from `dwebp`'s.

Encoding a 1200 × 630 social card and a 2400 × 1029 photo, lossy at quality 80 and lossless, at
each library's default effort, 4 for this package, with its fastest `effort: 0` in a column of its
own: it runs as fast as the fastest JavaScript encoder and writes smaller files. The others are
the pure-JavaScript encoders, `@jsquash/webp` (libwebp in WebAssembly), sharp and native libwebp. Every file is checked to decode first.

At quality 80, RGB PSNR matches libwebp's within half a decibel:

- Card: 39.97 dB, against libwebp's 40.44 and ts-webp's 39.04 at twice the size
- Photo: 39.10 dB, against libwebp's 39.23 and ts-webp's 35.90 at twice the size

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| File                                   | Runtime      |      @sdxc/webp | @stacksjs/ts-webp 0.1.7 | libwebpjs 0.2.0 | libwebp 1.6.0 (C) | @sdxc/webp, effort 0 | slim-webp-enc 1.4.0 | picowebpjs 1.0.0 | @jsquash/webp 1.5.0 (WebAssembly) | sharp 0.35.6 (libvips, native) |
| -------------------------------------- | ------------ | --------------: | ----------------------: | --------------: | ----------------: | -------------------: | ------------------: | ---------------: | --------------------------------: | -----------------------------: |
| Lossy, 2400 × 1029                     | Bun 1.4.5    |     50.1 (61.3) |           107.7 (115.7) |    99.7 (123.8) |       17.1 (19.6) |                      |                     |                  |                                   |                                |
| Lossy, 2400 × 1029                     | Node 26.15.0 |     57.4 (75.2) |           151.9 (171.0) |   278.6 (306.6) |                   |                      |                     |                  |                                   |                                |
| Lossy, 720 × 1200                      | Bun 1.4.5    |     20.0 (22.0) |             44.9 (52.3) |     38.6 (48.4) |         7.9 (8.0) |                      |                     |                  |                                   |                                |
| Lossy, 720 × 1200                      | Node 26.15.0 |     23.1 (34.2) |             63.4 (76.2) |   106.4 (135.0) |                   |                      |                     |                  |                                   |                                |
| Lossy with alpha, 480                  | Bun 1.4.5    |       3.6 (4.5) |               7.8 (9.9) |               – |         1.2 (1.2) |                      |                     |                  |                                   |                                |
| Lossy with alpha, 480                  | Node 26.15.0 |       4.5 (6.4) |             10.5 (15.0) |               – |                   |                      |                     |                  |                                   |                                |
| Lossy with lossless alpha, 480 (cwebp) | Bun 1.4.5    |       3.6 (4.3) |               7.7 (9.4) |               – |         1.1 (1.2) |                      |                     |                  |                                   |                                |
| Lossy with lossless alpha, 480 (cwebp) | Node 26.15.0 |      8.6 (10.2) |             10.7 (15.3) |               – |                   |                      |                     |                  |                                   |                                |
| Lossless, 720 × 1200 (cwebp)           | Bun 1.4.5    |     14.7 (18.1) |                       – |     56.5 (65.8) |       12.1 (13.9) |                      |                     |                  |                                   |                                |
| Lossless, 720 × 1200 (cwebp)           | Node 26.15.0 |     33.0 (37.5) |                       – |   220.4 (243.8) |                   |                      |                     |                  |                                   |                                |
| Encode q80, card 1200 × 630            | Bun 1.4.5    |     76.6 (90.4) |             29.6 (39.5) |                 |       26.8 (34.2) |          22.1 (27.0) |       181.7 (244.2) |    659.6 (687.2) |                       35.3 (38.9) |                    30.2 (36.7) |
| Encode q80, card 1200 × 630            | Node 26.15.0 |   171.8 (187.1) |             33.8 (43.7) |                 |                   |          41.0 (50.2) |       181.2 (255.8) |    508.5 (584.1) |                       34.8 (48.5) |                    26.5 (32.9) |
| Encode q80, photo 2400 × 1029          | Bun 1.4.5    |   521.7 (635.7) |           141.9 (163.3) |                 |     138.0 (199.8) |        110.4 (124.8) |       895.1 (985.6) |  2029.4 (2695.3) |                     197.6 (215.1) |                  241.2 (265.3) |
| Encode q80, photo 2400 × 1029          | Node 26.15.0 |   475.0 (627.9) |           162.9 (196.6) |                 |                   |        128.8 (171.4) |     1182.0 (1268.8) |  2431.6 (3065.2) |                     171.1 (206.0) |                  138.2 (200.4) |
| Encode lossless, card 1200 × 630       | Bun 1.4.5    |   167.9 (201.2) |             12.2 (13.3) |                 |     184.6 (247.4) |          10.5 (12.0) |                     |                  |                     178.4 (234.3) |                  152.7 (173.7) |
| Encode lossless, card 1200 × 630       | Node 26.15.0 |   247.9 (294.0) |             20.6 (39.0) |                 |                   |          13.0 (17.8) |                     |                  |                     185.1 (233.1) |                  156.0 (185.1) |
| Encode lossless, photo 2400 × 1029     | Bun 1.4.5    |   878.3 (961.0) |             87.1 (93.0) |                 |     798.2 (859.3) |         88.7 (124.7) |                     |                  |                    920.3 (1220.2) |                 928.2 (1113.5) |
| Encode lossless, photo 2400 × 1029     | Node 26.15.0 | 1086.0 (1300.4) |           151.1 (259.4) |                 |                   |          84.9 (90.2) |                     |                  |                    994.3 (1125.9) |                  875.5 (963.0) |

| File size                          | @sdxc/webp | @stacksjs/ts-webp 0.1.7 | @sdxc/webp, effort 0 | slim-webp-enc 1.4.0 | picowebpjs 1.0.0 | @jsquash/webp 1.5.0 (WebAssembly) | sharp 0.35.6 (libvips, native) |
| ---------------------------------- | ---------: | ----------------------: | -------------------: | ------------------: | ---------------: | --------------------------------: | -----------------------------: |
| Encode q80, card 1200 × 630        |      43 KB |                   87 KB |                59 KB |               56 KB |            48 KB |                             44 KB |                          44 KB |
| Encode q80, photo 2400 × 1029      |     336 KB |                  611 KB |               442 KB |              374 KB |           337 KB |                            337 KB |                         337 KB |
| Encode lossless, card 1200 × 630   |     229 KB |                  243 KB |               240 KB |                     |                  |                            228 KB |                         227 KB |
| Encode lossless, photo 2400 × 1029 |    2.70 MB |                 2.85 MB |              2.81 MB |                     |                  |                           2.68 MB |                        2.68 MB |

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
