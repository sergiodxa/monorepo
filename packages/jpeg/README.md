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

### Encode pixels

```typescript
import { encode } from "@sdxc/jpeg";

let data = new Uint8ClampedArray(width * height * 4); // straight RGBA, top row first
let encoded = encode({ width, height, data }, { quality: 86 });

return new Response(encoded.stream(), { headers: { "content-type": "image/jpeg" } });
// or: let bytes = await encoded.bytes(); // Result<Uint8Array, ImageError>
```

### Decode a file

```typescript
import { decode } from "@sdxc/jpeg";
import { isFailure } from "@sdxc/result";

let photo = await decode(bytes).image();
if (isFailure(photo)) return new Response(photo.error.message, { status: 422 });
photo.data.data; // Uint8ClampedArray, RGBA, alpha always 255
photo.data.orientation; // 1–8 from Exif; the pixels are as stored
```

### Decode as the bytes arrive

`decode` takes a `ReadableStream` as well as bytes. `bands()` streams a baseline file's rows as
their bytes arrive; `info()` resolves from the header and cancels the rest of the input.

```typescript
let decoded = decode(response.body, { signal: request.signal });
for await (let band of decoded.bands()) draw(band.data, band.y); // rows band.y to band.y + band.height
```

### Slice the work and cancel it

Both functions return at once and work when a reader is called, yielding to the event loop
every `budget` milliseconds (8 by default) so a request handler or UI thread stays responsive.
Aborting `signal` stops the work at the next row and fails every reader with `"aborted"`.

```typescript
let card = encode(image, { quality: 86, signal: AbortSignal.timeout(2000) });
```

### Read the size without decoding

```typescript
import { probe } from "@sdxc/jpeg";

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

### `decode(input: Uint8Array | ReadableStream<Uint8Array>, options?): DecodedImage<JPEG.Image>`

`info()`, `bands()` and `image()` readers over one decode. Baseline, extended and progressive Huffman-coded 8-bit JPEG: grayscale, YCbCr with any sampling
factors, RGB, and Adobe CMYK or YCCK converted to RGB, with restart markers. Pixels match libjpeg's
default decode. CMYK with an embedded CMYK profile converts through it to sRGB. `info()` reports
the Exif `orientation` and the `exif`, `icc` (joined from its `APP2` pieces) and `xmp` metadata.
Fails with `"unsupported"` for arithmetic coding, lossless, hierarchical and 12-bit
files, `"corrupt"` for an invalid marker, table or Huffman code, and `"truncated"` for a file cut
short.

- `options.signal`: an `AbortSignal` that stops the decode
- `options.budget`: milliseconds of work between yields, default `8`
- `options.maxPixels`: the largest frame to decode, default `100_000_000`; a larger `SOF` fails
  with `"unsupported"` before any buffer is allocated, and `Infinity` lifts the limit up to the
  2²⁸ pixels the decoder ever allocates

### `encode(input: Image | DecodedImage, options?): EncodedImage`

`bytes()` and `stream()` readers over a JFIF file. A `DecodedImage` is encoded from its rows as
they decode. Nothing throws: an invalid image (a dimension that is not a positive integer, or
`data` that is not `width * height * 4` bytes) fails both readers with an `ImageError` coded
`"corrupt"`; a dimension over 65535 or an option outside the values below fails them with
`"unsupported"`, the message naming the field or option.

- `options.quality`: 1–100 on libjpeg's scale, default `85`
- `options.subsampling`: `"4:2:0"` (default) or `"4:4:4"`, which keeps small colored text sharp
- `options.progressive`: `true` writes a progressive file a browser paints coarse-to-fine
- `options.optimize`: `false` codes with the standard Huffman tables, so a baseline file streams
  out row by row instead of after every pixel is read, a few percent larger; default `true`
- `options.background`: `[red, green, blue]` that transparent pixels are composited onto, default
  white
- `options.metadata`: `"keep"` copies an RGB ICC profile and the Exif block, without its GPS
  directory, from a `DecodedImage` source; `"strip"` (default) writes neither
- `options.signal` and `options.budget`, as for `decode`

### `probe(bytes: Uint8Array): Result<JPEG.Info, ImageError>`

The frame header's facts, read without decoding: `width`, `height`, `components` (1, 3 or 4),
`progressive`, `precision`, and `adobe` (an `APP14` segment, which marks CMYK as inverted). Frames
`decode` refuses fail with `"unsupported"`.

### `sniff(bytes: Uint8Array): boolean`

Whether the bytes start with `FF D8 FF`.

### `jpeg`

The `ImageCodec` for `@sdxc/image`: `format: "jpeg"`, `mimeType: "image/jpeg"`, extensions `jpg`
and `jpeg`, and the four functions above.

### Types

- `JPEG.Image`: `Image` plus `orientation: JPEG.Orientation`
- `JPEG.Orientation`: `ImageInfo.Orientation`, the Exif orientation tag from 1 to 8
- `JPEG.EncodeOptions`, `JPEG.Info`, and `JPEG.Codec`, the type of `jpeg`

## Pattern: A Photographic Social Card

A card built around a photo or illustration weighs a fraction as JPEG what it weighs as PNG.

```typescript
import { encode } from "@sdxc/jpeg";

let card = encode(canvas.toImage(), { quality: 86, subsampling: "4:4:4", progressive: true });

return new Response(card.stream(), {
	headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" },
});
```

## Performance

Median milliseconds per image, lower is better, on an Apple M5 with Node 26.15 running the package
bundled as an application ships it; the files and adapters are in `bench/`. Quality 85.

| Case                                |  @sdxc/jpeg | jpeg-js 0.4.4 | pdf.js 6.5 `JpegImage` |
| ----------------------------------- | ----------: | ------------: | ---------------------: |
| Decode 1200×630 baseline 4:2:0      |         5.6 |          12.2 |                   10.7 |
| Decode 2400×1029 baseline 4:2:0     |        18.0 |          41.5 |                   34.0 |
| Decode 2400×1029 baseline 4:4:4     |        22.4 |          63.8 |                   43.9 |
| Decode 2400×1029 progressive 4:2:0  |        20.0 |          46.0 |                   34.6 |
| Decode 1200×630 progressive (cjpeg) |         9.6 |          16.8 |                   15.8 |
| Decode 1200×630 grayscale (cjpeg)   |         2.6 |           7.0 |                    6.0 |
| Encode 1200×630, 4:2:0 / 4:4:4      |  9.0 / 12.5 |  22.0 (4:4:4) |                        |
| Encode 2400×1029, 4:2:0 / 4:4:4     | 28.8 / 41.7 |  73.1 (4:4:4) |                        |

Slicing at the default 8 ms budget costs under 2% on these files, 3% on the small progressive
one.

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
