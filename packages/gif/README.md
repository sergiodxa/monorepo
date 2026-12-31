# @sdxc/gif

GIF encoder and decoder for still images and animations, with no WebAssembly.

## Installation

```sh
npm add @sdxc/gif
```

Pixels and errors are the shared types of [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image),
and failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result); both
install alongside. It runs in Workers, Bun, Node and the browser.

## Usage

The root entry point exports the `gif` codec object. Each function is its own entry point, which
loads only the modules it needs:

| Entry point                  | Exports                |
| ---------------------------- | ---------------------- |
| `@sdxc/gif`                  | `gif`, and `GIF` types |
| `@sdxc/gif/decode`           | `decode`               |
| `@sdxc/gif/decode-animation` | `decodeAnimation`      |
| `@sdxc/gif/encode`           | `encode`               |
| `@sdxc/gif/encode-animation` | `encodeAnimation`      |
| `@sdxc/gif/probe`            | `probe`                |
| `@sdxc/gif/sniff`            | `sniff`                |

### Write an animation

```typescript
import { encodeAnimation } from "@sdxc/gif/encode-animation";

let file = encodeAnimation({
	frames: [
		{ image: open, duration: 900 }, // { width, height, data } in straight RGBA
		{ image: shut, duration: 100 }, // milliseconds
	],
});

return new Response(file.stream(), { headers: { "content-type": "image/gif" } });
// or: let bytes = await file.bytes(); // Result<Uint8Array, ImageError>
```

### Read an animation

```typescript
import { decodeAnimation } from "@sdxc/gif/decode-animation";
import { isFailure } from "@sdxc/result";

let animation = await decodeAnimation(bytes);
if (isFailure(animation)) return new Response(animation.error.message, { status: 422 });
let { width, height, frames, plays } = animation.data;
frames[0]?.image; // the whole picture at that moment, whatever the file stores
```

### One image

```typescript
import { decode } from "@sdxc/gif/decode";
import { encode } from "@sdxc/gif/encode";

let first = await decode(response.body).image(); // Result<Image, ImageError>
let bytes = await encode(image, { colors: 64 }).bytes();
```

`decode` stops reading after the first image, so the thumbnail of a long animation needs only the
start of the file.

### Register GIF with other formats

```typescript
import { gif } from "@sdxc/gif";
import { Images } from "@sdxc/image";
import { png } from "@sdxc/png";

let images = new Images([gif, png]);
let image = await images.decode(bytes).image(); // whichever format the bytes are
```

## API

### `encodeAnimation({ frames, plays? }, options?): EncodedImage`

Readers over an animated GIF.

- `frames`: `{ image, duration }` for each, all of one size. `duration` is in milliseconds, up to
  655,350
- `plays`: how many times the whole animation plays, 1 to 65,536 or `Infinity`, the default
- `options`: as in [`encode`](#encodeinput-options-encodedimage)

Only the rectangle that changed is stored for each frame, and equal frames in a row become one. All
share one palette, so what stays still looks the same throughout.

The format counts time in hundredths of a second. The rounding never adds up, so 30 frames of
`1000 / 30` last one second. No frame is shorter than 20 milliseconds, since browsers slow those
down to 100.

### `decodeAnimation(input, options?): Promise<Result<GIF.Animation, ImageError>>`

`width`, `height`, `frames` and `plays`, which `encodeAnimation` takes back. Each frame is a whole
image, already drawn over the ones before it. One that asks for 10 milliseconds or less answers 100,
as browsers show it. `maxPixels` limits all the frames together.

### `encode(input, options?): EncodedImage`

Readers over a GIF with one image, from an `Image` or a `DecodedImage`.

- `options.colors`: the most colors in the file, 2 to 256, transparency among them. An image within
  the limit is written exactly, and any other is reduced to the best colors. Default `256`
- `options.dither`: mixes two colors where the image has one between them, which hides bands and
  makes the file larger. Default `true`
- `options.signal`, `options.budget`: see [Run options](#run-options)

A GIF pixel is opaque or transparent. One under half opacity becomes transparent, and any other
opaque.

### `decode(input, options?): DecodedImage`

Readers over the first image as straight RGBA, from a `Uint8Array`, `ArrayBuffer`, `Blob`,
`ReadableStream<Uint8Array>` or `AsyncIterable<Uint8Array>`. Rows reach `bands()` as they expand,
and those of an interlaced image all at the end.

### `probe(bytes): Result<ImageInfo, ImageError>`

`width`, `height` and `alpha`, from the blocks before the first image. The first kilobyte of a file
is enough for almost all.

### `sniff(bytes): boolean`

Whether the bytes start with `GIF87a` or `GIF89a`.

### `gif: GIF.Codec`

The `ImageCodec` for `Images`: `format: "gif"`, `mimeType: "image/gif"`, `extensions: ["gif"]`, and
`sniff`, `probe`, `decode` and `encode` as above.

### Readers

`decode` returns a `DecodedImage` and the encoders an `EncodedImage`, both documented in
[`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image). Work starts on the first reader call.

- `DecodedImage`: `info()`, `bands()` and `image()`
- `EncodedImage`: `bytes()`, `blob()` and `stream()`

### Run options

- `signal`: an `AbortSignal` that stops the work and fails with `"aborted"`
- `budget`: milliseconds of work between yields to the event loop, default `8`
- `maxPixels`: the most pixels a decode allocates, default `100_000_000`

The work always runs on the thread that asks for it, so `thread` changes nothing.

### Errors

Every failure is an `ImageError` with `format: "gif"` and a `code`.

| Code          | When                                                                |
| ------------- | ------------------------------------------------------------------- |
| `format`      | The bytes do not start with a GIF signature                         |
| `truncated`   | The file or the data of an image ends early                         |
| `corrupt`     | A block or a code is wrong, or the image to encode is               |
| `unsupported` | An option, a duration, a side over 65,535, or more than `maxPixels` |
| `aborted`     | The caller's `signal` aborted                                       |

### Types

`GIF.EncodeOptions`, `GIF.Frame`, `GIF.Frames`, `GIF.Animation` and `GIF.Codec`, all from
`@sdxc/gif`.

## Pattern: Export a Pixel Art Sprite

[`@sdxc/pixel-art`](https://www.npmjs.com/package/@sdxc/pixel-art) draws the frames, and `scale`
enlarges them with sharp edges.

```typescript
import type { Sprite } from "@sdxc/pixel-art";

import { encodeAnimation } from "@sdxc/gif/encode-animation";

function toGIF(sprite: Sprite<string, "idle">) {
	let { duration, frames, loop } = sprite.animations.idle;
	return encodeAnimation({
		frames: frames.map((name) => ({ image: sprite.frame(name).scale(8).toImage(), duration })),
		plays: loop ? Infinity : 1,
	});
}
```

## Pattern: A Still Thumbnail of an Animation

```typescript
import { decode } from "@sdxc/gif/decode";
import { resize } from "@sdxc/image/resize";
import { encode } from "@sdxc/png/encode";

async function thumbnail(url: string): Promise<Response> {
	let response = await fetch(url);
	let small = resize(decode(response.body!), { width: 160 });
	return new Response(encode(small).stream(), { headers: { "content-type": "image/png" } });
}
```

## Pattern: Make an Animation Smaller

Fewer pixels, half the frames and fewer colors each cut the file.

```typescript
import type { GIF } from "@sdxc/gif";

import { encodeAnimation } from "@sdxc/gif/encode-animation";
import { resize } from "@sdxc/image/resize";
import { unwrap } from "@sdxc/result";

async function shrink({ frames, plays }: GIF.Animation) {
	let kept = frames.filter((_, index) => index % 2 === 0);
	let smaller = await Promise.all(
		kept.map(async ({ duration, image }) => ({
			image: unwrap(await resize(image, { width: 240 }).image()),
			duration: duration * 2,
		})),
	);
	return encodeAnimation({ frames: smaller, plays }, { colors: 64, dither: false });
}
```

## Pattern: Accept a GIF Upload

Read the size first, and give the whole animation a limit, since a small file can hold thousands of
frames.

```typescript
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { decodeAnimation } from "@sdxc/gif/decode-animation";
import { probe } from "@sdxc/gif/probe";
import { isFailure } from "@sdxc/result";

async function countFrames(file: File): Promise<number | string> {
	let bytes = new Uint8Array(await file.arrayBuffer());
	let info = probe(bytes);
	if (isFailure(info)) return info.error.message;
	if (info.data.width > 800) return "The image is wider than 800 pixels";

	let animation = await decodeAnimation(bytes, {
		maxPixels: 20_000_000,
		signal: AbortSignal.timeout(2_000),
	});
	return isFailure(animation) ? animation.error.message : animation.data.frames.length;
}
```

## Pattern: Play an Animation on a Canvas

Frames are whole images, so showing one takes a single call.

```typescript
import type { GIF } from "@sdxc/gif";

async function play(canvas: HTMLCanvasElement, { frames }: GIF.Animation, signal: AbortSignal) {
	let context = canvas.getContext("2d")!;
	for (let index = 0; !signal.aborted; index = (index + 1) % frames.length) {
		let { duration, image } = frames[index]!;
		let pixels = new Uint8ClampedArray(image.data);
		context.putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
		await new Promise((resolve) => setTimeout(resolve, duration));
	}
}
```

## Performance

Reading and writing 12 frames of 480 × 270: a pixel art scene of 6 colors, and moving gradients with
thousands. gifuct-js answers only what changed in a frame, so its row draws each on a canvas. gifenc
chooses new colors for every frame, and writes each one whole. Neither side dithers.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.5.0 and Node 26.15.1 on 2026-12-31, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.5.0        |     @sdxc/gif | omggif 1.0.10 | gifuct-js 2.1.2 |  gifenc 1.0.3 |
| ---------------- | ------------: | ------------: | --------------: | ------------: |
| decode pixel art |   0.27 (0.67) |    0.93 (1.4) |      0.84 (1.2) |               |
| decode gradients |     3.1 (3.8) |     8.0 (8.6) |       8.1 (9.0) |               |
| encode pixel art |     3.5 (3.9) |               |                 |     7.9 (8.0) |
| encode gradients | 126.2 (127.2) |               |                 | 966.1 (974.4) |

| Node 26.15.1     |     @sdxc/gif | omggif 1.0.10 | gifuct-js 2.1.2 |    gifenc 1.0.3 |
| ---------------- | ------------: | ------------: | --------------: | --------------: |
| decode pixel art |   0.58 (0.91) |    0.89 (1.2) |       1.6 (3.2) |                 |
| decode gradients |     5.2 (5.6) |     7.5 (7.9) |     14.3 (17.5) |                 |
| encode pixel art |     6.6 (6.7) |               |                 |     16.1 (16.3) |
| encode gradients | 143.5 (158.2) |               |                 | 1426.4 (1436.2) |

| File size        | @sdxc/gif | gifenc 1.0.3 |
| ---------------- | --------: | -----------: |
| encode pixel art |      6 KB |        32 KB |
| encode gradients |    225 KB |       242 KB |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/gif": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
