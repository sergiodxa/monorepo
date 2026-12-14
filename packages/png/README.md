# @sdxc/png

PNG encoder and decoder over Web Streams, with no WebAssembly.

## Installation

```sh
npm add @sdxc/png
```

Pixels and errors are the shared types of [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image),
and failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result); both
install alongside. It runs in Workers, Bun, Node and the browser, compressing with what each
runtime ships:

- Node: `node:zlib` streams, which run on zlib's thread pool
- Bun: `node:zlib` to deflate and `DecompressionStream` to inflate, the faster of its two each way
- Workers and the browser: `CompressionStream` and `DecompressionStream`

## Usage

The root entry point exports the `png` codec object; each of its functions is also its own entry
point, which loads only the modules that function needs:

| Entry point        | Exports                |
| ------------------ | ---------------------- |
| `@sdxc/png`        | `png`, and `PNG` types |
| `@sdxc/png/decode` | `decode`               |
| `@sdxc/png/encode` | `encode`               |
| `@sdxc/png/probe`  | `probe`                |
| `@sdxc/png/sniff`  | `sniff`                |

Import a subpath when the code needs one function of PNG, and `png` when it picks a format at run
time or registers codecs with `@sdxc/image`.

### Encode pixels

```typescript
import { encode } from "@sdxc/png/encode";

let image = { width, height, data: new Uint8ClampedArray(width * height * 4) }; // straight RGBA
let file = encode(image);

return new Response(file.stream(), { headers: { "content-type": "image/png" } });
// or: let bytes = await file.bytes(); // Result<Uint8Array, ImageError>
```

An opaque image is written as RGB, and one of 256 colors or fewer as an indexed PNG.

### Decode a file

```typescript
import { decode } from "@sdxc/png/decode";
import { isFailure } from "@sdxc/result";

let image = await decode(bytes).image();
if (isFailure(image)) return new Response(image.error.message, { status: 422 });
image.data.data; // Uint8ClampedArray, straight RGBA, 8 bits per channel
```

### Decode as the bytes arrive

`decode` takes a `ReadableStream`, a `Blob`, an `ArrayBuffer` or an async iterable as well as
bytes. A non-interlaced image's rows reach `bands()` as they inflate.

```typescript
import { decode } from "@sdxc/png/decode";

let decoded = decode(file.stream(), { signal: AbortSignal.timeout(5000) });
let info = await decoded.info(); // Result<ImageInfo, ImageError>, from the first chunks
for await (let band of decoded.bands()) draw(band); // rows band.y to band.y + band.height
```

### Read the header without decoding

```typescript
import { probe } from "@sdxc/png/probe";
import { sniff } from "@sdxc/png/sniff";

if (sniff(bytes)) {
	let info = probe(bytes); // Result<{ format: "png", width, height, alpha }, ImageError>
}
```

`probe` reads only the chunks before the first `IDAT`, so the start of a download is enough.

### Register PNG with other formats

```typescript
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";

let images = new Images([png, jpeg]);
let image = await images.decode(bytes).image(); // whichever format the bytes are
```

## API

### `decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage`

From `@sdxc/png/decode`. Readers over the image as 8-bit straight RGBA, from a `Uint8Array`,
`ArrayBuffer`, `Blob`, `ReadableStream<Uint8Array>` or `AsyncIterable<Uint8Array>`.

- Reads every color type and bit depth, palettes with `tRNS` transparency, and Adam7 interlacing
- Rounds 16-bit samples to 8 bits, and reads a palette index past `PLTE` as opaque black
- Publishes a non-interlaced image's rows as they inflate, an Adam7 image's all at the end
- Reports an `iCCP` profile, an `eXIf` block with its orientation, and XMP in `info().metadata`
- Ignores chunk CRCs, and once the last row decodes, a wrong Adler-32 or bytes after the data

### `encode(input: Image | DecodedImage, options?: PNG.EncodeOptions & ImageCodec.RunOptions): EncodedImage`

From `@sdxc/png/encode`. Readers over a non-interlaced PNG: indexed for 256 colors or fewer, else
RGB when opaque and RGBA otherwise. Each scanline takes libpng's heuristic filter, compressed at
zlib level 5 on Node and Bun and at the runtime's default elsewhere.

- `options.alpha`: `"auto"` (default) drops alpha when every pixel is opaque, or when a
  `DecodedImage`'s header declares none; `"keep"` always writes RGBA
- `options.palette`: `true` (default) writes 256 colors or fewer as `PLTE` plus `tRNS` at 1, 2, 4
  or 8 bits per pixel; `false` always writes truecolor
- `options.text`: `tEXt` entries such as `{ Software: "My App" }`; keywords are 1–79 Latin-1
  characters, values Latin-1 with no NUL
- `options.metadata`: `"keep"` copies an RGB ICC profile and the Exif block, without its GPS
  directory, from a `DecodedImage`; `"strip"` (default) writes neither
- `options.signal`, `options.budget`, `options.thread`: see [Run options](#run-options)

A `DecodedImage` is written row by row as it decodes. While `palette` is on, its colors are counted
first, so a source of 256 colors or fewer is held until its last row.

Nothing throws. An invalid `Image` (a dimension that is not a positive integer, or `data` that is
not `width * height * 4` bytes) fails the readers with `"corrupt"`; an invalid option fails them
with `"unsupported"`, naming it.

### `probe(bytes: Uint8Array): Result<ImageInfo, ImageError>`

From `@sdxc/png/probe`. `width`, `height` and `alpha` (an alpha color type or a valid `tRNS`),
read from the chunks before the first `IDAT`. A `tRNS` whose length does not fit the color type is
ignored here and in `decode`, as libpng ignores it.

### `sniff(bytes: Uint8Array): boolean`

From `@sdxc/png/sniff`. Whether the bytes start with the eight-byte PNG signature, the check
`Images` runs to pick this codec.

### `png: PNG.Codec`

From `@sdxc/png`. The `ImageCodec` for `@sdxc/image`'s `Images`: `format: "png"`,
`mimeType: "image/png"`, `extensions: ["png"]`, and `sniff`, `probe`, `decode` and `encode` as
above. Its `encode` is always present, so `png.encode(image)` needs no check.

### Readers

`decode` returns a `DecodedImage` and `encode` an `EncodedImage`, both documented in
[`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image). Work starts on the first reader call,
and every reader can be called any number of times.

- `DecodedImage`: `info()`, `bands()` (a `ReadableStream<ImageBand>`) and `image()`
- `EncodedImage`: `bytes()`, `blob()` (typed `image/png`) and `stream()`

Every promise resolves to a `Result`, so none rejects; `stream()` and `bands()` error instead.

### Run options

`ImageCodec.RunOptions` from `@sdxc/image`, taken by `decode` and `encode`:

- `signal`: an `AbortSignal` that stops the work at the next row, fails every reader with
  `"aborted"` and cancels the input stream
- `budget`: milliseconds of work between yields to the event loop, default `8`; `Infinity` runs to
  the end. On Node and Bun the data inflates off the event loop either way
- `maxPixels`: the largest image `decode` allocates, default `100_000_000`; a larger `IHDR` fails
  with `"unsupported"`, and `Infinity` lifts it up to the decoder's own 2²⁸ pixels
- `thread`: `false` runs the work here, `true` on the shared `@sdxc/threads` pool, a `Pool` on that
  pool. Unset, a decode of 0.25 megapixels or more and an encode of 0.1 megapixels or more run on a
  thread where the runtime has threads

```typescript
import { decode } from "@sdxc/png/decode";

let preview = decode(bytes, { thread: false }); // always here, in slices
```

On a thread, readers, events, aborts and errors behave as inline. A bundle keeps the threads only
when it splits dynamic imports into chunks (`bun build --splitting`, esbuild, Vite); a single-file
bundle, and Cloudflare Workers, run every job inline.

### Errors

Every reader resolves to a `Result` whose failure is an `ImageError` with `format: "png"` and a
`code`. The message names the chunk or field at fault.

| Code          | When                                                                             |
| ------------- | -------------------------------------------------------------------------------- |
| `format`      | The bytes do not start with the PNG signature                                    |
| `truncated`   | The file or its pixel data ends early                                            |
| `corrupt`     | `IHDR`, `PLTE`, chunk order, a scanline's filter type or the pixel data is wrong |
| `unsupported` | An unknown critical chunk or method, an image over `maxPixels`, or an option     |
| `aborted`     | The caller's `signal` aborted; its reason is the `cause`                         |

### Types

- `PNG.EncodeOptions`: the `encode` options above, without the run options
- `PNG.Codec`: the type of `png`

Both come from `@sdxc/png`; `Image`, `ImageInfo`, `ImageBand` and `ImageError` come from
`@sdxc/image`.

## Pattern: A Small Indexed PNG for a Flat Card

An antialiased card holds thousands of colors, too many for the default palette. `quantize`
reduces them first, and `encode` writes the result at 8 bits per pixel or fewer. On social
cards that cuts the file by a third to two thirds; leave `dither` off for smooth gradients.

```typescript
import type { Image } from "@sdxc/image";

import { quantize } from "@sdxc/image/transform";
import { encode } from "@sdxc/png/encode";

function cardResponse(card: Image): Response {
	let reduced = quantize(card, { colors: 64, dither: false }); // flat fills need no dithering
	let file = encode(reduced, { text: { Software: "Card renderer" } });
	return new Response(file.stream(), { headers: { "content-type": "image/png" } });
}
```

## Pattern: Draw a Social Card into a Response

[`@sdxc/raster`](https://www.npmjs.com/package/@sdxc/raster) renders off the request thread and hands its
pixels to `encode` as an `Image`.

```typescript
import { encode } from "@sdxc/png/encode";
import { Canvas, color } from "@sdxc/raster";
import { isFailure } from "@sdxc/result";

async function socialCard(): Promise<Response> {
	let canvas = new Canvas(1200, 630);
	canvas.fillRect(0, 0, 1200, 630, color("#0b0c10"));
	canvas.fillRect(80, 520, 1040, 8, color("#f5c518"));

	let image = await canvas.render();
	if (isFailure(image)) return new Response(image.error.message, { status: 500 });
	return new Response(encode(image.data).stream(), {
		headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" },
	});
}
```

## Pattern: Re-encode an Upload as It Streams

`encode` writes a `DecodedImage`'s rows while it is still decoding. Read the header first so a
bad file gets a status code before the body starts. `palette: false` keeps a few-color image
streaming too.

```typescript
import { decode } from "@sdxc/png/decode";
import { encode } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";

async function clean(request: Request): Promise<Response> {
	if (!request.body) return new Response("Send a PNG", { status: 400 });

	let upload = decode(request.body, { signal: request.signal, maxPixels: 25_000_000 });
	let info = await upload.info();
	if (isFailure(info)) return new Response(info.error.message, { status: 422 });

	let file = encode(upload, { palette: false, signal: request.signal }); // metadata stripped
	return new Response(file.stream(), { headers: { "content-type": "image/png" } });
}
```

## Pattern: Keep the Color Profile Without the Location

Encoders strip metadata by default. `metadata: "keep"` copies the RGB ICC profile and the Exif
block, minus its GPS directory, so colors stay right and the camera data survives.

```typescript
import { decode } from "@sdxc/png/decode";
import { encode } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";

async function reencode(file: Blob) {
	let source = decode(file);
	let info = await source.info();
	if (isFailure(info)) return info;
	info.data.metadata?.icc; // the profile, when the file has one

	return await encode(source, { metadata: "keep" }).bytes();
}
```

## Pattern: Accept Damaged Files the Way Browsers Do

`decode` reads past damage that leaves every row intact, so a file a browser shows also decodes
here. What remains is a broken image; map its `code` to a response.

- A wrong chunk CRC is ignored
- A wrong or missing Adler-32, or bytes after the zlib stream, are ignored once the last row decodes

```typescript
import type { ImageError } from "@sdxc/image";

import { decode } from "@sdxc/png/decode";
import { isFailure } from "@sdxc/result";

let STATUS: Record<ImageError.Code, number> = {
	format: 415,
	truncated: 422,
	corrupt: 422,
	unsupported: 422,
	aborted: 499,
};

async function readUpload(file: Blob) {
	let image = await decode(file).image();
	if (isFailure(image)) {
		return new Response(image.error.message, { status: STATUS[image.error.code] });
	}
	return image.data; // straight RGBA
}
```

## Pattern: Refuse Huge Uploads Before Decoding

`probe` sizes the image from its first chunks, and `maxPixels` makes the decoder refuse a forged
header before it allocates anything.

```typescript
import { decode } from "@sdxc/png/decode";
import { probe } from "@sdxc/png/probe";
import { isFailure } from "@sdxc/result";

let MAX_PIXELS = 16_000_000;

async function accept(file: Blob) {
	let head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
	let info = probe(head);
	if (isFailure(info)) return new Response(info.error.message, { status: 415 });
	if (info.data.width * info.data.height > MAX_PIXELS) {
		return new Response("Image too large", { status: 413 });
	}
	return await decode(file, { maxPixels: MAX_PIXELS }).image();
}
```

## Pattern: Transcode a PNG to WebP or JPEG

Any encoder that takes an `Image` or a `DecodedImage` accepts a PNG decode, so converting is one
call. JPEG has no alpha, so translucent pixels are composited onto its `background`.

```typescript
import { jpeg } from "@sdxc/jpeg";
import { decode } from "@sdxc/png/decode";
import { webp } from "@sdxc/webp";

function convert(file: Blob, to: "webp" | "jpeg") {
	let source = decode(file);
	if (to === "webp") return webp.encode(source, { quality: 85 });
	return jpeg.encode(source, { quality: 85, background: [255, 255, 255] });
}
```

## Pattern: Keep Alpha for Compositing

A sprite or layer that is opaque today may be drawn over other art later. `alpha: "keep"` always
writes RGBA, so every file of a set has the same color type.

```typescript
import type { Image } from "@sdxc/image";

import { encode } from "@sdxc/png/encode";

async function saveLayer(layer: Image) {
	return await encode(layer, { alpha: "keep" }).bytes(); // RGBA even when every pixel is opaque
}
```

## Performance

Decoding and encoding generated 1200 × 630 cards and a 2400 × 1029 photo against the
pure-JavaScript PNG libraries. Those inflate and deflate with pako or fflate, except pngjs, which
uses Node's zlib. fast-png's decoder skips expanding to RGBA, returning a palette file as one
index per pixel, and its encoder skips filtering, so its files are larger.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5              |   @sdxc/png | fast-png 8.0.0 | UPNG.js 2.1.0 |   pngjs 7.0.0 |
| ---------------------- | ----------: | -------------: | ------------: | ------------: |
| decode card RGBA       |   2.3 (3.0) |    15.0 (15.9) |     6.2 (6.9) |     3.8 (4.3) |
| decode card RGB        |   1.7 (2.3) |    11.3 (12.6) |     4.1 (4.8) |     2.6 (3.5) |
| decode photo 2400×1029 | 16.0 (16.9) |  104.3 (107.5) |   33.3 (34.6) |   35.4 (37.5) |
| decode card palette    |  0.83 (1.5) |      3.7 (4.2) |     1.9 (2.2) |     2.2 (2.9) |
| decode card RGBA Adam7 |   3.3 (3.9) |    21.3 (24.6) |    9.1 (10.1) |     7.4 (8.0) |
| decode card RGB 16-bit | 13.9 (14.9) |    81.1 (83.0) |   28.3 (30.0) |   40.1 (41.6) |
| encode card RGBA       |   9.4 (9.9) |    64.2 (70.7) |   29.3 (30.4) |   21.0 (22.0) |
| encode card RGB        |   2.2 (2.7) |    23.9 (25.4) |   11.0 (11.7) |   22.4 (23.5) |
| encode photo 2400×1029 | 66.2 (68.8) |  137.9 (156.0) | 518.9 (537.0) | 128.5 (131.3) |

| Node 26.15.0           |     @sdxc/png | fast-png 8.0.0 | UPNG.js 2.1.0 |   pngjs 7.0.0 |
| ---------------------- | ------------: | -------------: | ------------: | ------------: |
| decode card RGBA       |     2.9 (3.8) |      6.3 (8.0) |    7.4 (10.5) |     6.6 (7.1) |
| decode card RGB        |     2.8 (3.6) |      4.6 (6.5) |     5.6 (7.7) |     5.1 (5.6) |
| decode photo 2400×1029 |   14.1 (15.6) |    36.4 (38.0) |   52.4 (58.3) |   38.9 (41.3) |
| decode card palette    |     1.7 (2.4) |      1.5 (1.9) |     2.7 (3.2) |     5.7 (6.4) |
| decode card RGBA Adam7 |     4.0 (5.0) |    10.1 (15.8) |   10.8 (14.8) |     9.0 (9.4) |
| decode card RGB 16-bit |   12.4 (13.5) |    35.6 (42.3) |   42.7 (46.9) |   58.3 (61.7) |
| encode card RGBA       |   12.4 (13.9) |    18.4 (20.6) |   47.3 (59.0) |   21.1 (22.0) |
| encode card RGB        |     4.4 (4.7) |    13.8 (15.8) |   14.3 (15.0) |   23.5 (24.5) |
| encode photo 2400×1029 | 119.8 (123.7) |  131.4 (136.8) | 721.9 (738.4) | 144.8 (152.0) |

| File size              | @sdxc/png | fast-png 8.0.0 | UPNG.js 2.1.0 | pngjs 7.0.0 |
| ---------------------- | --------: | -------------: | ------------: | ----------: |
| encode card RGBA       |     17 KB |          70 KB |         28 KB |       32 KB |
| encode card RGB        |      5 KB |          29 KB |          9 KB |        8 KB |
| encode photo 2400×1029 |   3.26 MB |        6.59 MB |       3.31 MB |     4.19 MB |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/png": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
