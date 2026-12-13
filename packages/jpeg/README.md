# @sdxc/jpeg

Baseline and progressive JPEG decoder and encoder in TypeScript, with no WebAssembly.

## Installation

```sh
npm add @sdxc/jpeg
```

Pixels and errors are the shared types of [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image),
and decode failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result);
both install alongside. It runs in Workers, Bun, Node and the browser.

## Usage

### Encode pixels

```typescript
import { encode } from "@sdxc/jpeg";

let data = new Uint8ClampedArray(width * height * 4); // straight RGBA, top row first
let bytes = await encode({ width, height, data }, { quality: 86 });

return new Response(bytes, { headers: { "content-type": "image/jpeg" } });
```

### Decode a file

```typescript
import { decode } from "@sdxc/jpeg";
import { isFailure } from "@sdxc/result";

let photo = await decode(bytes);
if (isFailure(photo)) return new Response(photo.error.message, { status: 422 });
photo.data.data; // Uint8ClampedArray, RGBA, alpha always 255
photo.data.orientation; // 1–8 from Exif; the pixels are as stored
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
let image = await images.decode(bytes); // whichever format the bytes are
```

## API

### `decode(bytes: Uint8Array): Promise<Result<JPEG.Image, ImageError>>`

Baseline, extended and progressive Huffman-coded 8-bit JPEG: grayscale, YCbCr with any sampling
factors, RGB, and Adobe CMYK or YCCK converted to RGB, with restart markers. Pixels match libjpeg's
default decode. Fails with `"unsupported"` for arithmetic coding, lossless, hierarchical and 12-bit
files, `"corrupt"` for an invalid marker, table or Huffman code, and `"truncated"` for a file cut
short.

### `encode(image: Image, options?: JPEG.EncodeOptions): Promise<Uint8Array>`

A JFIF file with Huffman tables optimized for the image. Rejects with a `RangeError` when `data` is
not `width * height * 4` bytes or a dimension is outside 1–65535.

- `options.quality`: 1–100 on libjpeg's scale, default `85`
- `options.subsampling`: `"4:2:0"` (default) or `"4:4:4"`, which keeps small colored text sharp
- `options.progressive`: `true` writes a progressive file a browser paints coarse-to-fine
- `options.background`: `[red, green, blue]` that transparent pixels are composited onto, default
  white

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
- `JPEG.Orientation`: `1 | 2 | 3 | 4 | 5 | 6 | 7 | 8`, the Exif orientation tag
- `JPEG.EncodeOptions`, `JPEG.Info`, and `JPEG.Codec`, the type of `jpeg`

## Pattern: A Photographic Social Card

A card built around a photo or illustration weighs a fraction as JPEG what it weighs as PNG.

```typescript
import { encode } from "@sdxc/jpeg";

let card = await encode(canvas.toImage(), { quality: 86, subsampling: "4:4:4", progressive: true });

return new Response(card, {
	headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" },
});
```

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
