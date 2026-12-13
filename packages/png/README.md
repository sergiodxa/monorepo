# @sdxc/png

PNG encoder and decoder over Web Streams, with no WebAssembly.

## Installation

```sh
npm add @sdxc/png
```

Pixels and errors are the shared types of [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image),
and decode failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result);
both install alongside. Compression goes through `CompressionStream` and `DecompressionStream`, so it
runs in Workers, Bun, Node and the browser.

## Usage

### Encode pixels

```typescript
import { encode } from "@sdxc/png";

let data = new Uint8ClampedArray(width * height * 4); // straight RGBA, top row first
let png = encode({ width, height, data });

return new Response(png.stream(), { headers: { "content-type": "image/png" } });
```

`encode` returns at once; `stream()` yields the file as it is written and `bytes()` resolves to
`Result<Uint8Array, ImageError>`. An image with no transparent pixel is written as RGB, a quarter
smaller before compression. Pass `{ alpha: "keep" }` to always write RGBA.

### Decode a file

```typescript
import { decode } from "@sdxc/png";
import { isFailure } from "@sdxc/result";

let image = await decode(bytes).image();
if (isFailure(image)) return new Response(image.error.message, { status: 422 });
image.data.data; // Uint8ClampedArray, RGBA, 8 bits per channel
```

Every color type and bit depth, palettes with transparency, 16-bit samples and Adam7 interlacing
read back as the same 8-bit RGBA layout.

### Decode while the file downloads

```typescript
let decoded = decode(response.body, { signal: request.signal });

let info = await decoded.info(); // as soon as the header arrives
for await (let band of decoded.bands()) draw(band); // rows from the top as they inflate
```

`decode` takes the bytes or a stream of them and returns readers at once. A non-interlaced image's
rows reach `bands()` as the data inflates; an Adam7 image's arrive together at the end. Reading only
`info()` stops after the header and cancels the stream. `encode` accepts a `DecodedImage` too, and
writes its rows while they are still decoding:

```typescript
return new Response(encode(decode(upload.stream())).stream());
```

### Share the thread, cancel the work

Decoding and encoding yield to the event loop after every `budget` milliseconds of work (8 by
default), so a page stays responsive and a Worker's other requests keep moving; `budget: Infinity`
runs to the end. Aborting `signal` stops the work at the next row, fails every reader with the
`aborted` code and cancels the input stream.

### Read the size without decoding

```typescript
import { probe } from "@sdxc/png";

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

The PNG file, read with `bytes()` (`Promise<Result<Uint8Array, ImageError>>`) or `stream()`
(`ReadableStream<Uint8Array>`), each callable any number of times. Each scanline takes the filter
that compresses best by libpng's heuristic, at zlib's default level, since `CompressionStream` has no
level setting. Throws a `RangeError` at once when `data` is not `width * height * 4` bytes, a
dimension is not a positive integer, or a `text` entry is not valid `tEXt`.

- `options.alpha`: `"auto"` (default) drops the alpha channel when every pixel of an `Image` is
  opaque, or when a `DecodedImage`'s header declares no alpha; `"keep"` writes it anyway
- `options.text`: `tEXt` entries, such as `{ Software: "My App" }`; keywords are 1–79 Latin-1
  characters
- `options.signal`, `options.budget`: see above

### `decode(input: Uint8Array | ReadableStream<Uint8Array>, options?): DecodedImage`

Readers over the image as 8-bit straight RGBA: `info()`, `bands()` and `image()`, each callable any
number of times. 16-bit samples round to 8 bits; ancillary chunks such as `gAMA`, `iCCP` and `tEXt`
are read past. Takes `signal` and `budget`.

### `probe(bytes: Uint8Array): Result<ImageInfo, ImageError>`

The width, height and whether the file carries alpha (an alpha color type or a `tRNS` chunk), read
from the chunks before the first `IDAT`.

### `sniff(bytes: Uint8Array): boolean`

Whether the bytes start with the PNG signature.

### `png`

The `@sdxc/image` codec for PNG: `format: "png"`, `mimeType: "image/png"`, `extensions: ["png"]`,
and the four functions above. Its `encode` is always present.

### Errors

Every failure is an `ImageError` from `@sdxc/image` with `format: "png"` and a `code`:

| Code          | When                                                                     |
| ------------- | ------------------------------------------------------------------------ |
| `format`      | The bytes do not start with the PNG signature                            |
| `corrupt`     | A CRC, `IHDR`, `PLTE`, chunk order or the compressed pixel data is wrong |
| `unsupported` | An unknown critical chunk, filter or method, or an image over 2²⁸ pixels |
| `truncated`   | The file or its pixel data ends early                                    |
| `aborted`     | The caller's `signal` aborted; its reason is the `cause`                 |

The message names the chunk or field at fault.

### Types

- `PNG.EncodeOptions`: `{ alpha?: "auto" | "keep"; text?: Record<string, string> }`
- `PNG.Codec`: the type of `png`

`Image`, `ImageInfo` and `ImageError` come from `@sdxc/image`.

## Pattern: Round-Trip Assertions in Tests

Decoding what a renderer encoded lets a test assert on pixels rather than on file bytes.

```typescript
import { decode, encode } from "@sdxc/png";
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
