# @sdxc/png

PNG encoder and decoder over Web Streams, with no WebAssembly.

## Installation

```sh
npm add @sdxc/png
```

Pixels and errors are the shared types of [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image),
and decode failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result);
both install alongside. Compression goes through `node:zlib` streams on Node, which run it on
zlib's thread pool, and through `CompressionStream` and `DecompressionStream` in Workers and the
browser; Bun deflates with `node:zlib` and inflates with `DecompressionStream`, the faster of its
two in each direction. It runs on all four.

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

let data = new Uint8ClampedArray(width * height * 4); // straight RGBA, top row first
let png = encode({ width, height, data });

return new Response(png.stream(), { headers: { "content-type": "image/png" } });
```

`encode` returns at once; `stream()` yields the file as it is written and `bytes()` resolves to
`Result<Uint8Array, ImageError>`. An image with no transparent pixel is written as RGB, a quarter
smaller before compression. Pass `{ alpha: "keep" }` to always write RGBA.

### Decode a file

```typescript
import { decode } from "@sdxc/png/decode";
import { isFailure } from "@sdxc/result";

let image = await decode(bytes).image();
if (isFailure(image)) return new Response(image.error.message, { status: 422 });
image.data.data; // Uint8ClampedArray, RGBA, 8 bits per channel
```

Every color type and bit depth, palettes with transparency, 16-bit samples and Adam7 interlacing
read back as the same 8-bit RGBA layout.

### Decode while the file downloads

```typescript
import { decode } from "@sdxc/png/decode";

let decoded = decode(response.body, { signal: request.signal });

let info = await decoded.info(); // as soon as the header arrives
for await (let band of decoded.bands()) draw(band); // rows from the top as they inflate
```

`decode` takes the bytes or a stream of them and returns readers at once. A non-interlaced image's
rows reach `bands()` as the data inflates; an Adam7 image's arrive together at the end. Reading only
`info()` stops after the header and cancels the stream. `encode` accepts a `DecodedImage` too, and
writes its rows while they are still decoding:

```typescript
import { decode } from "@sdxc/png/decode";
import { encode } from "@sdxc/png/encode";

return new Response(encode(decode(upload.stream())).stream());
```

### Share the thread, cancel the work

Decoding and encoding yield to the event loop after every `budget` milliseconds of work (8 by
default), so a page stays responsive and a Worker's other requests keep moving; `budget: Infinity`
runs to the end. Image data inflates off the event loop in Bun and Node, so a decode leaves timers
and I/O running between its rows even with `budget: Infinity`. Aborting `signal` stops the work at
the next row, fails every reader with the `aborted` code and cancels the input stream.

### Read the size without decoding

```typescript
import { probe } from "@sdxc/png/probe";

let info = probe(bytes); // Result<{ format: "png", width, height, alpha }, ImageError>
```

`probe` reads only the chunks before the first `IDAT`, so the start of a download is enough.

### Register PNG with other formats

```typescript
import { Images } from "@sdxc/image";
import { png } from "@sdxc/png";

let images = new Images([png]);
let image = await images.decode(bytes).image(); // routed by the file's signature
```

## API

### `encode(input: Image | DecodedImage, options?): EncodedImage`

From `@sdxc/png/encode`. The PNG file, read with `bytes()`
(`Promise<Result<Uint8Array, ImageError>>`) or `stream()` (`ReadableStream<Uint8Array>`), each
callable any number of times. Each scanline takes the filter that compresses best by libpng's
heuristic, at zlib level 5 on Node and Bun and at the runtime's default level elsewhere, since
`CompressionStream` has no level setting. Nothing throws: an invalid image (a dimension that is not
a positive integer, or `data` that is not `width * height * 4` bytes) fails both readers with an
`ImageError` coded `"corrupt"`, and an `alpha` other than `"auto"` or `"keep"` or a `text` entry
that is not valid `tEXt` fails them with `"unsupported"`, the message naming the field or option.

- `options.alpha`: `"auto"` (default) drops the alpha channel when every pixel of an `Image` is
  opaque, or when a `DecodedImage`'s header declares no alpha; `"keep"` writes it anyway
- `options.palette`: `true` (default) writes an image of 256 or fewer distinct colors as an indexed
  PNG at 1, 2, 4 or 8 bits per pixel, with `tRNS` for its translucent entries; `false` always
  writes truecolor
- `options.text`: `tEXt` entries, such as `{ Software: "My App" }`; keywords are 1–79 Latin-1
  characters, values Latin-1 with no NUL
- `options.metadata`: `"keep"` copies an RGB ICC profile (`iCCP`) and the Exif block (`eXIf`),
  without its GPS directory, from a `DecodedImage` source; `"strip"` (default) writes neither
- `options.signal`, `options.budget`: see above

### `decode(input: Uint8Array | ReadableStream<Uint8Array>, options?): DecodedImage`

From `@sdxc/png/decode`. Readers over the image as 8-bit straight RGBA: `info()`, `bands()` and
`image()`, each callable any number of times. 16-bit samples round to 8 bits; ancillary chunks such
as `gAMA`, `iCCP` and `tEXt` are read past. Takes `signal`, `budget` and `maxPixels` (default
`100_000_000`): an `IHDR` larger than `maxPixels` fails with `"unsupported"` before the image is
allocated, and `Infinity` lifts it.

### `probe(bytes: Uint8Array): Result<ImageInfo, ImageError>`

From `@sdxc/png/probe`. The width, height and whether the file carries alpha (an alpha color type or
a valid `tRNS` chunk), read from the chunks before the first `IDAT`. A `tRNS` whose length does not
fit the color type or the palette is ignored by `probe` and `decode` alike, as libpng ignores it.

### `sniff(bytes: Uint8Array): boolean`

From `@sdxc/png/sniff`. Whether the bytes start with the PNG signature.

### `png`

From `@sdxc/png`. The `@sdxc/image` codec for PNG: `format: "png"`, `mimeType: "image/png"`,
`extensions: ["png"]`, and the four functions above. Its `encode` is always present.

### Errors

Every failure is an `ImageError` from `@sdxc/image` with `format: "png"` and a `code`:

| Code          | When                                                                             |
| ------------- | -------------------------------------------------------------------------------- |
| `format`      | The bytes do not start with the PNG signature                                    |
| `corrupt`     | `IHDR`, `PLTE`, chunk order, a scanline's filter type or the pixel data is wrong |
| `unsupported` | An unknown critical chunk or method, or an image over `maxPixels` or 2²⁸ pixels  |
| `truncated`   | The file or its pixel data ends early                                            |
| `aborted`     | The caller's `signal` aborted; its reason is the `cause`                         |

The message names the chunk or field at fault. Like browsers, `decode` and `probe` read past
damage that leaves every row intact: chunk CRCs go unchecked, and once the last row decodes, a
wrong or missing zlib Adler-32 and bytes after the zlib stream are ignored.

### Types

- `PNG.EncodeOptions`: `{ alpha?: "auto" | "keep"; text?: Record<string, string> }`
- `PNG.Codec`: the type of `png`

Both come from `@sdxc/png`; `Image`, `ImageInfo` and `ImageError` come from `@sdxc/image`.

## Performance

Mean milliseconds per call on an Apple M5, from `vp test bench --run --project packages
packages/png/bench`, against the pure-JavaScript PNG libraries on the same generated files. The
others inflate and deflate with pako or fflate in JavaScript (pngjs uses Node's native zlib); this
package deflates with `node:zlib` and inflates with `node:zlib` on Node and `DecompressionStream` on
Bun. fast-png's decoder returns raw samples without expanding them to RGBA, and its encoder skips
filtering at a faster zlib level, so its files are 2–4.5× larger.

| Bun 1.4.2              | @sdxc/png | fast-png | UPNG.js | pngjs |
| ---------------------- | --------: | -------: | ------: | ----: |
| decode card RGBA       |       2.2 |     15.7 |     6.5 |   3.9 |
| decode card RGB        |       1.7 |     11.2 |     4.1 |   2.8 |
| decode photo 2400×1029 |      16.1 |    108.4 |    36.2 |  38.6 |
| decode card palette    |       0.9 |      4.0 |     1.9 |   4.6 |
| decode card RGBA Adam7 |       3.2 |     18.1 |     8.8 |  12.7 |
| decode card RGB 16-bit |      13.6 |     73.6 |    27.1 |  43.2 |
| encode card RGBA       |       8.5 |     29.5 |    28.1 |  20.1 |
| encode card RGB        |       6.3 |     22.5 |    10.2 |  20.7 |
| encode photo 2400×1029 |      62.1 |    130.0 |   486.3 | 121.3 |

| Node 26.15             | @sdxc/png | fast-png | UPNG.js | pngjs |
| ---------------------- | --------: | -------: | ------: | ----: |
| decode card RGBA       |       3.6 |      5.9 |     6.9 |   6.0 |
| decode card RGB        |       3.1 |      4.0 |     5.0 |   6.6 |
| decode photo 2400×1029 |      20.4 |     34.1 |    49.5 |  41.3 |
| decode card palette    |       1.5 |      1.5 |     2.5 |   7.7 |
| decode card RGBA Adam7 |       4.6 |      9.4 |    10.7 |  12.6 |
| decode card RGB 16-bit |      15.8 |     33.6 |    41.7 |  57.1 |
| encode card RGBA       |      11.6 |     18.4 |    45.1 |  20.3 |
| encode card RGB        |       9.3 |     14.0 |    15.4 |  23.4 |
| encode photo 2400×1029 |     130.8 |    128.0 |   692.1 | 138.0 |

The cards are 1200×630. Files from `encode` are the smallest of the four: 15 KB for the RGBA card
(fast-png 70 KB, UPNG.js 28 KB, pngjs 32 KB) and 3.26 MB for the photo (6.59, 3.31 and 4.19 MB).
The default 8 ms `budget` costs no measurable time over `budget: Infinity`.

## Pattern: Round-Trip Assertions in Tests

Decoding what a renderer encoded lets a test assert on pixels rather than on file bytes.

```typescript
import { decode } from "@sdxc/png/decode";
import { encode } from "@sdxc/png/encode";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

test("the first pixel is red", async () => {
	let data = new Uint8ClampedArray(4 * 4 * 4).fill(255);
	data.set([255, 0, 0, 255], 0);

	let file = unwrap(await encode({ width: 4, height: 4, data }).bytes());
	let image = unwrap(await decode(file).image());
	expect([...image.data.subarray(0, 4)]).toEqual([255, 0, 0, 255]);
});
```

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
