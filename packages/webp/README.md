# @sdxc/webp

WebP decoder for lossy, lossless and alpha images in TypeScript, with no WebAssembly.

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

let artwork = await decode(bytes);
if (isFailure(artwork)) return new Response(artwork.error.message, { status: 422 });
artwork.data.data; // Uint8ClampedArray, straight RGBA, top row first
artwork.data.animated; // true when this is the first frame of an animation
```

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
let image = await images.decode(bytes); // whichever format the bytes are
```

## API

### `decode(bytes: Uint8Array): Promise<Result<WebP.Image, ImageError>>`

Reads simple and extended (`VP8X`) files: VP8L lossless with every transform, color cache and
per-block prefix codes; VP8 lossy with segments and both loop filters; and `ALPH` alpha, raw or
compressed, with any of its filters. Pixels match libwebp's default decode. An animation returns its
first frame on a transparent canvas of the animation's size, with `animated: true`. ICC, Exif and
XMP chunks are read past.

Fails with `"format"` for bytes that are not a RIFF `WEBP` file, `"truncated"` for a file or
bitstream cut short, `"corrupt"` for an invalid container, header or bitstream, and `"unsupported"`
for a canvas over 2²⁸ pixels.

### `probe(bytes: Uint8Array): Result<ImageInfo, ImageError>`

Width, height and alpha from the first chunk alone: the `VP8X` canvas, or the `VP8 ` or `VP8L`
header.

### `sniff(bytes: Uint8Array): boolean`

Whether the bytes start with `RIFF`, a size, and `WEBP`.

### `webp`

The `ImageCodec` for `@sdxc/image`: `format: "webp"`, `mimeType: "image/webp"`, extension `webp`,
and the three functions above. It has no `encode`.

### Types

- `WebP.Image`: `Image` plus `animated: boolean`
- `WebP.Codec`: the type of `webp`

## Pattern: Draw WebP Artwork into a PNG

Decode the artwork a site already serves, then hand the pixels to any encoder that takes an `Image`.

```typescript
import { encode } from "@sdxc/png";
import { unwrap } from "@sdxc/result";
import { decode } from "@sdxc/webp";

let response = await fetch("https://example.com/artwork.webp");
let artwork = unwrap(await decode(new Uint8Array(await response.arrayBuffer())));

let png = await encode(artwork); // the same straight RGBA, no conversion
```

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
