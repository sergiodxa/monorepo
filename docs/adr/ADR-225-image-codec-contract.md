# ADR-225: `@sdxc/image` Is the Contract Every Image Format Implements

## Status

**Accepted** - 2026-12-13

## Background

`@sdxc/png` ([ADR-149](./ADR-149-png-package.md)) is the repo's only image format package,
and every image consumer is written against it: `@sdxc/raster` returns a `PNG.Image` from
`toImage()` and encodes it in `toPNG()`, `@sdxc/pdf` decodes PNG to embed it, `@sdxc/qr` writes
one, and the social cards of the blog, uptime, sdxc-site and sdxc-api end in `canvas.toPNG()`.

[ADR-224](./ADR-224-jpeg-and-webp-packages.md) adds JPEG and WebP. Written in the same
style, each would declare its own image type and error, and every consumer would learn three
APIs, branch on which one it holds, and grow a dependency per format. A page that accepts an
upload would have to guess the format before it could pick a decoder.

## Context

The formats differ in what they encode and how, but what a consumer needs from each is the
same:

- **Pixels in one layout.** PNG already returns straight RGBA, 8 bits per channel, row-major,
  top row first: the layout of the web's `ImageData` and of `Raster.ImageSource`.
- **Recognition from the bytes.** Every format starts with a signature (`89 50 4E 47`,
  `FF D8 FF`, `RIFF….WEBP`), which is more reliable than a file extension or a
  `Content-Type` header.
- **Size without decoding.** `og:image:width`, an `<img width height>`, a PDF placement or an
  upload limit needs the dimensions, which every format stores in its header.
- **Encoding where the format supports it,** with options that belong to the format (PNG's
  `alpha`, JPEG's `quality` and `subsampling`).
- **One failure shape,** so a caller reports a bad upload the same way whatever its format.

## Decision

Create `@sdxc/image`: the image type, the codec contract, the shared error and a class that
gathers codecs. It knows no format. Each format package keeps its functions and also exports
an adapter implementing the contract.

### The contract

```ts
export interface Image {
	width: number;
	height: number;
	/** `width * height * 4` bytes, straight RGBA, 8 bits per channel, top row first. */
	data: Uint8ClampedArray;
}

export interface ImageInfo {
	format: string;
	width: number;
	height: number;
	/** Whether the file carries an alpha channel, as its header declares. */
	alpha: boolean;
}

export interface ImageCodec<EncodeOptions = never> {
	/** A short name, `"png"`, `"jpeg"`, `"webp"`, that `ImageInfo.format` and errors report. */
	format: string;
	mimeType: string;
	extensions: ReadonlyArray<string>;
	/** Whether `bytes` start with this format's signature; reads at most the first 32 bytes. */
	sniff(bytes: Uint8Array): boolean;
	/** The header's facts, read without decoding pixels. */
	probe(bytes: Uint8Array): Result<ImageInfo, ImageError>;
	decode(bytes: Uint8Array): Promise<Result<Image, ImageError>>;
	/** Present on formats that write; a well-formed `Image` always encodes. */
	encode?(image: Image, options?: EncodeOptions): Promise<Uint8Array>;
}
```

- **`Image` is the only pixel type.** `PNG.Image`, `Raster.ImageSource` and the types ADR-224
  sketched collapse into it, so a decoded image passes to `@sdxc/raster`, `@sdxc/pdf` or any
  encoder unchanged.
- **`sniff` and `probe` are synchronous** and read only the header, so routing an upload or
  sizing an image costs microseconds.
- **`encode` is optional.** A decode-only codec, such as WebP at first, still implements the
  contract, and TypeScript narrows on `codec.encode` being present.
- **`EncodeOptions` is the codec's own type**, so `jpeg.encode(image, { quality: 86 })` checks
  the options against JPEG.

### The error

```ts
export class ImageError extends Error {
	constructor(
		readonly format: string,
		readonly code: "format" | "truncated" | "corrupt" | "unsupported",
		message: string,
		options?: ErrorOptions,
	);
}
```

- `"format"`: the bytes are not this format, or, from `Images`, no registered codec claims them.
- `"truncated"`: the file ends before the format says it should.
- `"corrupt"`: a checksum, header or entropy-coded stream is invalid.
- `"unsupported"`: a valid file using a feature the codec does not implement (12-bit JPEG,
  arithmetic coding); the message names the feature.

`PNGError` maps onto it: `signature` becomes `"format"`, `crc`, `header` and `inflate` become
`"corrupt"`. Codec-specific detail lives in the message and `cause`, which is where a caller
looks for it in a log.

### Gathering codecs

```ts
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { webp } from "@sdxc/webp";

let images = new Images([png, jpeg, webp]);

let artwork = await images.decode(bytes); // the codec whose `sniff` claims the bytes
let info = images.probe(bytes); // { format: "webp", width, height, alpha }
let codec = images.find(bytes); // ImageCodec | undefined
let card = await jpeg.encode(canvas.toImage(), { quality: 86 });
```

- **`Images` is one configured instance**, like the repo's other runtime classes: the codecs
  an app accepts, built once in an initializer and shared.
- **Decoding goes through `Images`** because it is content-routed; **encoding goes through
  the codec**, which is the only place the format's options are typed.
- **`images.byMimeType("image/webp")`** returns a codec for a caller that knows the format
  already, such as a route serving an `Accept`-negotiated response.
- An app registers only the codecs it reads, so a Worker that accepts PNG never bundles a
  VP8 decoder.

### Format packages are adapters

Each format package depends on `@sdxc/image` and exports, beside its functions, one codec
object named after the format:

```ts
import { decode, encode, png } from "@sdxc/png"; // png: ImageCodec<PNG.EncodeOptions>
```

- `decode` and `encode` keep working on their own for a caller that handles one format, and
  now take and return `Image` and fail with `ImageError`.
- The format namespace (`PNG`, `JPEG`, `WebP`) keeps only what is format-specific: its
  `EncodeOptions`, and any extra fields its `decode` reports (JPEG's Exif `orientation`,
  WebP's `animated`), returned as an `Image` with those fields added.

### Consumers move to the contract

- **`@sdxc/raster`** drops its dependency on `@sdxc/png`. `toImage()` returns `Image`,
  `ImageSource` becomes `Image`, and `toPNG()` is removed; callers write
  `png.encode(canvas.toImage())`, or `jpeg.encode(…)` for a photographic card.
- **`@sdxc/pdf`** reads an image through `Images`: it already passes JPEG bytes through as
  `DCTDecode`, and now uses `probe` for the dimensions and component count instead of its own
  marker scan, and `decode` for every other format.
- **`@sdxc/qr`** keeps writing PNG through `png.encode`.
- **The four apps** with social cards replace `canvas.toPNG()` with
  `png.encode(canvas.toImage())`, and their tests decode through `png.decode` as now.

These are breaking changes to `@sdxc/png` and `@sdxc/raster`, released without deprecated
aliases; the release notes list each migration step.

## Consequences

### Positive

- **One API for every format.** A consumer learns `decode`, `probe` and `encode` once; a new
  format is one more adapter, with nothing to change in the consumers.
- **Uploads and remote images route by content,** not by a name or header a client controls.
- **`@sdxc/raster` stops depending on a format,** so drawing and encoding are chosen
  separately.
- **`@sdxc/pdf` loses its private JPEG header parser** in favour of the shared probe.

### Negative

- **Breaking changes across two published packages and four apps** in one release.
- **One more package** for every format to depend on, even a caller that only uses one
  format's functions; it holds types, one error class and a small class, a few kilobytes.
- **The shared error codes are coarser** than `PNGError`'s six; a test that asserted `"crc"`
  now asserts `"corrupt"` and the message.

### Neutral

- Color management, animation and metadata stay per format: the contract carries pixels and
  dimensions, and a format adds fields only where its decode reports them.

## Implementation Plan

1. **Create `@sdxc/image`**: `Image`, `ImageInfo`, `ImageCodec`, `ImageError`, `Images`, with
   tests against a fake codec.
2. **Make `@sdxc/png` an adapter**: export `png`, add `sniff` and `probe` (the `IHDR` chunk),
   move `decode`/`encode` to `Image` and `ImageError`.
3. **Move `@sdxc/raster` to `Image`**, removing `toPNG`, and update `@sdxc/pdf`, `@sdxc/qr`
   and the four apps, one commit per workspace.
4. **Build `@sdxc/jpeg` and `@sdxc/webp` as adapters**, as ADR-224 describes.
5. **Publish `@sdxc/image`** following the new-package checklist in `AGENTS.md`.

## Alternatives Considered

### 1. Each format package with its own types, no shared package

**Rejected because**: consumers would branch on three APIs and three errors, and every new
format would touch every consumer.

### 2. One `@sdxc/image` package containing every codec

**Rejected because**: a consumer that reads PNG would ship JPEG and VP8 decoders, and the repo
gives each file format its own package.

### 3. A structural contract with no package (each format repeats the interface)

**Rejected because**: the interface, the error class and the content routing would be copied
into every format, and drift between copies is exactly what a contract prevents.

### 4. `images.encode(image, "image/jpeg", options)`

**Rejected because**: the options' type would have to be the union of every format's, losing
the check that `quality` belongs to JPEG; encoding through the codec keeps it.

## References

- [ADR-149: `@sdxc/png`](./ADR-149-png-package.md)
- [ADR-151: `@sdxc/raster`](./ADR-151-raster-package.md)
- [ADR-224: `@sdxc/jpeg` and `@sdxc/webp`](./ADR-224-jpeg-and-webp-packages.md)
- [WHATWG MIME Sniffing: image type patterns](https://mimesniff.spec.whatwg.org/#matching-an-image-type-pattern)
