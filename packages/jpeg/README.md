# @sdxc/jpeg

Baseline and progressive JPEG decoder and encoder in TypeScript, with no WebAssembly.

## Installation

```sh
npm add @sdxc/jpeg
```

Pixels and errors are the shared types of [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image),
and failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result);
both install alongside. It runs in Workers, Bun, Node and the browser.

## Usage

The root entry point exports the `jpeg` codec object; each of its functions is also its own entry
point, which loads only the modules that function needs:

| Entry point         | Exports                  |
| ------------------- | ------------------------ |
| `@sdxc/jpeg`        | `jpeg`, and `JPEG` types |
| `@sdxc/jpeg/decode` | `decode`                 |
| `@sdxc/jpeg/encode` | `encode`                 |
| `@sdxc/jpeg/probe`  | `probe`                  |
| `@sdxc/jpeg/sniff`  | `sniff`                  |

Import a subpath when the code needs one function of JPEG, and `jpeg` when it picks a format at
run time or registers codecs with `@sdxc/image`.

### Encode pixels

```typescript
import { encode } from "@sdxc/jpeg/encode";

let image = { width, height, data: new Uint8ClampedArray(width * height * 4) }; // straight RGBA
let encoded = encode(image, { quality: 86 });

return new Response(encoded.stream(), { headers: { "content-type": "image/jpeg" } });
// or: let bytes = await encoded.bytes(); // Result<Uint8Array, ImageError>
```

### Decode a file

```typescript
import { decode } from "@sdxc/jpeg/decode";
import { isFailure } from "@sdxc/result";

let photo = await decode(bytes).image();
if (isFailure(photo)) return new Response(photo.error.message, { status: 422 });
photo.data.data; // Uint8ClampedArray, RGBA, alpha always 255
photo.data.orientation; // 1–8 from Exif; the pixels are as stored
```

### Decode as the bytes arrive

`decode` takes a `ReadableStream`, a `Blob`, an `ArrayBuffer` or an async iterable as well as
bytes. `bands()` streams a baseline file's rows as their bytes arrive; `info()` resolves from the
header and pauses the rest of the input until a reader wants pixels.

```typescript
import { decode } from "@sdxc/jpeg/decode";

let decoded = decode(file.stream(), { signal: AbortSignal.timeout(5000) });
let info = await decoded.info(); // Result<ImageInfo, ImageError>, from the first bytes
for await (let band of decoded.bands()) draw(band); // rows band.y to band.y + band.height
```

### Slice the work and cancel it

Both functions return at once and work when a reader is called, yielding to the event loop
every `budget` milliseconds (8 by default) so a request handler or UI thread stays responsive.
Aborting `signal` stops the work at the next row and fails every reader with `"aborted"`.

```typescript
import { encode } from "@sdxc/jpeg/encode";

let card = encode(image, { quality: 86, signal: AbortSignal.timeout(2000) });
```

### Run on a thread

On Node, Bun and browsers, a decode of 0.25 megapixels or more and an encode of 0.1 megapixels or
more run on a warm thread from `@sdxc/threads`, so the calling thread stays free. Rows, events,
aborts and errors behave as they do inline. `thread` overrides the choice.

```typescript
import { Pool } from "@sdxc/threads";

let thumbnail = decode(small, { thread: true }); // always on the shared pool
let preview = decode(bytes, { thread: false }); // always here, in slices
let poster = encode(image, { thread: new Pool({ size: 2 }) }); // on a pool of your own
```

A bundle keeps the threads only when it splits dynamic imports into chunks (`bun build
--splitting`, esbuild `--splitting`, Vite), since a thread loads the codec's handler file by its
URL. In a single-file bundle, and on Cloudflare Workers, every job runs inline.

### Read the size without decoding

```typescript
import { probe } from "@sdxc/jpeg/probe";

let info = probe(bytes); // Result<{ format: "jpeg", width, height, alpha: false, components, … }, ImageError>
```

### Register JPEG with other formats

```typescript
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";

let images = new Images([png, jpeg]);
let image = await images.decode(bytes).image(); // whichever format the bytes are
```

## API

### `decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage<JPEG.Image>`

From `@sdxc/jpeg/decode`. `info()`, `bands()` and `image()` readers over one decode, from a
`Uint8Array`, `ArrayBuffer`, `Blob`, `ReadableStream<Uint8Array>` or `AsyncIterable<Uint8Array>`.
Pixels match libjpeg's default decode.

- Reads baseline, extended and progressive Huffman-coded 8-bit JPEG, with restart markers
- Reads grayscale, YCbCr with any sampling factors, RGB, and Adobe CMYK or YCCK as RGB
- Converts CMYK through its embedded CMYK profile to sRGB, when the file has one
- Reports the Exif `orientation`, and `exif`, `icc` (joined from its `APP2` pieces) and `xmp`
- Publishes a baseline file's rows as their bytes arrive, a progressive file's all at the end

- `options.signal`: an `AbortSignal` that stops the decode and cancels the input
- `options.budget`: milliseconds of work between yields, default `8`; `Infinity` runs to the end
- `options.maxPixels`: the largest frame to decode, default `100_000_000`; a larger `SOF` fails
  with `"unsupported"` before any buffer is allocated, and `Infinity` lifts the limit up to the
  2²⁸ pixels the decoder ever allocates
- `options.thread`: `false` decodes here, `true` on the shared pool, a `Pool` on that pool;
  unset, a frame of 0.25 megapixels or more decodes on a thread where the runtime has threads

### `encode(input: Image | DecodedImage, options?: JPEG.EncodeOptions & ImageCodec.RunOptions): EncodedImage`

From `@sdxc/jpeg/encode`. `bytes()`, `blob()` and `stream()` readers over a JFIF file. A
`DecodedImage` encoded with `optimize: false` is written from its rows as they decode.

- `options.quality`: 1–100 on libjpeg's scale, default `85`
- `options.subsampling`: `"4:2:0"` (default) or `"4:4:4"`, which keeps small colored text sharp
- `options.progressive`: `true` writes a progressive file a browser paints coarse-to-fine;
  default `false`
- `options.optimize`: `false` codes with the standard Huffman tables, so a baseline file streams
  out row by row instead of after every pixel is read, a few percent larger; default `true`
- `options.background`: `[red, green, blue]`, 0–255 each, that translucent pixels are composited
  onto, default `[255, 255, 255]`
- `options.metadata`: `"keep"` copies an RGB ICC profile and the Exif block, without its GPS
  directory, from a `DecodedImage` source; `"strip"` (default) writes neither
- `options.signal` and `options.budget`, as for `decode`
- `options.thread`: as for `decode`; unset, an image of 0.1 megapixels or more encodes on a thread

Nothing throws. An invalid `Image` (a dimension that is not a positive integer, or `data` that is
not `width * height * 4` bytes) fails every reader with `"corrupt"`; a dimension over 65535 or an
invalid option fails them with `"unsupported"`, naming it.

### `probe(bytes: Uint8Array): Result<JPEG.Info, ImageError>`

From `@sdxc/jpeg/probe`. The frame header's facts, read without decoding: `width`, `height`,
`components` (1, 3 or 4), `progressive`, `precision`, and `adobe` (an `APP14` segment, which marks
CMYK as inverted). Frames `decode` refuses fail with `"unsupported"`, naming the feature.

### `sniff(bytes: Uint8Array): boolean`

From `@sdxc/jpeg/sniff`. Whether the bytes start with `FF D8 FF`, the check `Images` runs to pick
this codec.

### `jpeg: JPEG.Codec`

From `@sdxc/jpeg`. The `ImageCodec` for `@sdxc/image`'s `Images`: `format: "jpeg"`,
`mimeType: "image/jpeg"`, `extensions: ["jpg", "jpeg"]`, and `sniff`, `probe`, `decode` and `encode`
as above. Its `encode` is always present, so `jpeg.encode(image)` needs no check.

### Errors

Every reader resolves to a `Result` whose failure is an `ImageError` with `format: "jpeg"` and a
`code`:

| Code          | When                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------- |
| `format`      | The bytes do not start with the `SOI` marker                                             |
| `truncated`   | The file ends before its frame header or its last scan                                   |
| `corrupt`     | An invalid marker, table or Huffman code, or an `Image` to encode with the wrong shape   |
| `unsupported` | Arithmetic coding, lossless, hierarchical or 12-bit; a frame past `maxPixels`; an option |
| `aborted`     | The caller's `signal` aborted; its reason is the `cause`                                 |

### Types

- `JPEG.Image`: `Image` plus `orientation: JPEG.Orientation`, the pixels as stored with the
  rotation a viewer applies
- `JPEG.Orientation`: the Exif orientation tag from 1 to 8; 1 is upright, 3 upside down, 6 and 8
  a quarter turn, and 2, 4, 5 and 7 those mirrored
- `JPEG.EncodeOptions`: the `encode` options above, without `signal` and `budget`
- `JPEG.Info`: `ImageInfo` plus `components`, `adobe`, `progressive` and `precision`, for a
  caller that embeds the JPEG stream as is (a PDF's `DCTDecode`) and must name its color space
- `JPEG.Codec`: the type of `jpeg`

All come from `@sdxc/jpeg`.

## Pattern: Resize a Photo While It Downloads

The decode reads the response body as it arrives, the resize filters rows as they decode, and
`optimize: false` lets the encoder write each row as the resize finishes it, so the whole
pipeline holds a few rows at a time and nothing waits for the full download.

```typescript
import { resize } from "@sdxc/image/resize";
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/jpeg/encode";
import { isFailure } from "@sdxc/result";

async function thumbnail(url: string, signal: AbortSignal) {
	let response = await fetch(url, { signal });
	if (!response.ok || !response.body) return null;

	let photo = decode(response.body, { signal, maxPixels: 40_000_000 });
	let small = resize(photo, { width: 640, signal });
	let bytes = await encode(small, { quality: 80, optimize: false }).bytes();
	if (isFailure(bytes)) return null; // the source's own error: "format", "truncated", …
	return bytes.data;
}
```

## Pattern: Stream a JPEG Response

`stream()` starts the response before the last byte is encoded. A failure after the headers are
sent can only error the body, so read the header first: a file that is not a JPEG, too large or
unsupported is answered with a status code, and only the pixel work streams.

```typescript
import { resize } from "@sdxc/image/resize";
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/jpeg/encode";
import { isFailure } from "@sdxc/result";

async function handle(request: Request): Promise<Response> {
	if (!request.body) return new Response("Send a JPEG", { status: 400 });

	let upload = decode(request.body, { signal: request.signal, maxPixels: 25_000_000 });
	let info = await upload.info();
	if (isFailure(info)) return new Response(info.error.message, { status: 422 });

	let preview = resize(upload, { width: 1200, height: 630, signal: request.signal });
	let jpeg = encode(preview, { quality: 82, progressive: true, signal: request.signal });
	return new Response(jpeg.stream(), {
		headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" },
	});
}
```

## Pattern: Keep Camera Data Without the Location

Encoders strip metadata by default. With `metadata: "keep"` a re-encoded upload keeps its RGB
color profile, camera, lens and capture time, but not the GPS directory with where it was taken.
`orient` turns the pixels upright and sets the Exif orientation to 1, so no viewer turns them
twice.

```typescript
import { orient } from "@sdxc/image/transform";
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/jpeg/encode";
import { isFailure } from "@sdxc/result";

async function reencodeUpload(file: File) {
	let upright = orient(decode(file));
	let bytes = await encode(upright, { quality: 88, metadata: "keep" }).bytes();
	if (isFailure(bytes)) return bytes; // an ImageError the caller answers with a 422
	return bytes; // Exif without GPS, the RGB profile, orientation 1
}
```

## Pattern: Preview a CMYK Print File

Print files are often Adobe CMYK JPEGs with the press profile embedded. `probe` tells them apart
without decoding, and `decode` converts their ink through that profile to sRGB, or with the naive
conversion when there is none. The preview is an ordinary RGB JPEG.

```typescript
import { resize } from "@sdxc/image/resize";
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/jpeg/encode";
import { probe } from "@sdxc/jpeg/probe";
import { isFailure } from "@sdxc/result";

async function printPreview(bytes: Uint8Array) {
	let header = probe(bytes);
	if (isFailure(header)) return header;
	let isCMYK = header.data.components === 4;

	let preview = resize(decode(bytes), { width: 800 });
	let jpeg = await encode(preview, { quality: 85 }).bytes();
	if (isFailure(jpeg)) return jpeg;
	return { isCMYK, preview: jpeg.data };
}
```

## Pattern: Progressive JPEG for Large Hero Images

A progressive file paints a blurry whole image first and sharpens as it loads, which reads better
than a top-down reveal for a full-width hero on a slow connection.

```typescript
import type { Image } from "@sdxc/image";

import { encode } from "@sdxc/jpeg/encode";

function hero(image: Image): Response {
	let file = encode(image, { quality: 80, progressive: true });
	return new Response(file.stream(), { headers: { "content-type": "image/jpeg" } });
}
```

## Pattern: Sharp Text on a Colored Card

The default 4:2:0 subsampling stores color at half resolution, which blurs small colored text
and thin lines. `subsampling: "4:4:4"` keeps full-resolution color for a somewhat larger file.

```typescript
import type { Image } from "@sdxc/image";

import { encode } from "@sdxc/jpeg/encode";

async function cardJPEG(card: Image) {
	return await encode(card, { quality: 88, subsampling: "4:4:4" }).bytes();
}
```

## Pattern: Flatten a Transparent PNG onto a Background

JPEG has no alpha channel, so `encode` composites translucent pixels onto `background`. Pick the
color of the page the image sits on, so its soft edges blend in.

```typescript
import { encode } from "@sdxc/jpeg/encode";
import { decode } from "@sdxc/png/decode";

function flattened(logo: Blob) {
	return encode(decode(logo), { quality: 90, background: [247, 245, 240] }); // the page's color
}
```

## Performance

Decoding and encoding against [jpeg-js](https://www.npmjs.com/package/jpeg-js) and the
`JpegImage` decoder of [pdf.js](https://www.npmjs.com/package/pdfjs-dist), the fastest maintained
pure-JavaScript JPEG codecs. jpeg-js encodes 4:4:4 only, and pdf.js only decodes.

- Files: a 1200 × 630 social card and a 2400 × 1029 photo at quality 85, in 4:2:0, 4:4:4 and
  progressive, plus `cjpeg`'s progressive and grayscale output
- Slicing at the default 8 ms budget costs under 2%, and 3% on the small progressive file

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                                |  @sdxc/jpeg | jpeg-js 0.4.4 | pdf.js 6.5.438 `JpegImage` |
| ---------------------------------------- | ----------: | ------------: | -------------------------: |
| decode card 1200×630 baseline 4:2:0      |   4.2 (4.9) |    9.7 (10.7) |                  7.9 (8.8) |
| decode photo 2400×1029 baseline 4:2:0    | 14.4 (15.6) |   30.4 (32.0) |                25.5 (26.6) |
| decode photo 2400×1029 baseline 4:4:4    | 17.1 (18.0) |   44.4 (46.3) |                33.9 (35.0) |
| decode photo 2400×1029 progressive 4:2:0 | 16.0 (16.9) |   30.7 (32.2) |                25.3 (26.3) |
| decode card 1200×630 progressive (cjpeg) |   8.3 (8.9) |   13.1 (13.8) |                12.1 (12.7) |
| decode card 1200×630 grayscale (cjpeg)   |   1.9 (2.5) |     6.3 (6.9) |                  4.4 (4.9) |
| encode card 1200×630 4:2:0               |   7.0 (7.4) |               |                            |
| encode card 1200×630 4:4:4               | 10.0 (10.5) |   20.7 (21.5) |                            |
| encode photo 2400×1029 4:2:0             | 21.6 (22.4) |               |                            |
| encode photo 2400×1029 4:4:4             | 32.2 (33.4) |   58.5 (59.6) |                            |

| Node 26.15.0                             |  @sdxc/jpeg | jpeg-js 0.4.4 | pdf.js 6.5.438 `JpegImage` |
| ---------------------------------------- | ----------: | ------------: | -------------------------: |
| decode card 1200×630 baseline 4:2:0      |   5.1 (5.6) |   10.8 (20.9) |                10.2 (12.5) |
| decode photo 2400×1029 baseline 4:2:0    | 17.2 (18.2) |   39.7 (58.2) |                34.7 (37.4) |
| decode photo 2400×1029 baseline 4:4:4    | 21.9 (22.9) |   63.1 (79.3) |                42.9 (46.1) |
| decode photo 2400×1029 progressive 4:2:0 | 20.7 (21.7) |   43.4 (62.2) |                34.2 (36.4) |
| decode card 1200×630 progressive (cjpeg) | 10.0 (10.5) |   16.6 (28.4) |                15.8 (19.1) |
| decode card 1200×630 grayscale (cjpeg)   |   2.5 (2.8) |     7.1 (7.7) |                  5.8 (6.7) |
| encode card 1200×630 4:2:0               |   8.8 (9.0) |               |                            |
| encode card 1200×630 4:4:4               | 12.2 (12.8) |   20.4 (26.5) |                            |
| encode photo 2400×1029 4:2:0             | 28.4 (29.1) |               |                            |
| encode photo 2400×1029 4:4:4             | 40.1 (40.9) |   71.3 (79.2) |                            |

| File size                    | @sdxc/jpeg | jpeg-js 0.4.4 |
| ---------------------------- | ---------: | ------------: |
| encode card 1200×630 4:2:0   |     107 KB |               |
| encode card 1200×630 4:4:4   |     144 KB |        150 KB |
| encode photo 2400×1029 4:2:0 |     324 KB |               |
| encode photo 2400×1029 4:4:4 |     453 KB |        466 KB |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/jpeg": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
