# ADR-224: `@sdxc/jpeg` and `@sdxc/webp` Are Image Codecs for the Web's Photographic Formats

## Status

**Proposed** - 2026-12-13

## Background

`@sdxc/png` ([ADR-149](./ADR-149-png-package.md)) and `@sdxc/raster`
([ADR-151](./ADR-151-raster-package.md)) render social cards in TypeScript, in a Worker or a
command line, without WebAssembly. Both stop at PNG, and two jobs keep running into that edge:

- **Reading artwork.** Illustrations and photos on a site ship as JPEG or WebP. Drawing one
  into a card means converting it to PNG first, by hand, outside the repo. The Malfoid Puzzle
  social cards were made that way: a Python script with Pillow, macOS system fonts and
  illustrations decoded from WebP, which no one else can rerun. The same wall came up when the
  packages were used outside this repository.
- **Writing cards.** A card built around an illustration is a photographic image. As PNG it
  weighs several times what the same card weighs as a JPEG (the Puzzle card is about 110 KB as
  a quality 86 JPEG), and every link preview downloads it.

The web settled on two lossy formats every browser decodes: JPEG and WebP. Link-preview
crawlers (X, Facebook, LinkedIn, Slack, iMessage, WhatsApp) all read JPEG and PNG; WebP support
among them is uneven.

## Context

"JPEG" names several standards, and only one fits:

| Format            | Standard       | Browsers                                               | Link previews |
| ----------------- | -------------- | ------------------------------------------------------ | ------------- |
| JPEG (JFIF)       | ITU T.81, 1992 | All                                                    | All           |
| JPEG 2000         | ISO/IEC 15444  | None now (Safari dropped it)                           | None          |
| JPEG XR           | ISO/IEC 29199  | None (Internet Explorer only)                          | None          |
| JPEG XL           | ISO/IEC 18181  | Safari 17+; Chromium announced its return in late 2025 | None          |
| JPEG AI (learned) | ISO/IEC 6048   | None; aimed at machine vision and video pipelines      | None          |

WebP has two unrelated codecs behind one RIFF container: **VP8** (lossy, derived from the
VP8 video intra frame) and **VP8L** (lossless, Huffman-coded with predictive transforms), plus
an `ALPH` chunk that gives a lossy image an alpha plane and a `VP8X` header for extended
features (alpha, animation, ICC, EXIF).

## Decision

Create two format packages as adapters of `@sdxc/image`
([ADR-225](./ADR-225-image-codec-contract.md)): each exports its own `decode`, and `encode`
where it writes, and one `ImageCodec` object named after the format, takes and returns `Image`, and
fails with `ImageError`. Neither has another dependency, and neither uses WebAssembly.

### What the contract fixes

- **Pixels** are `Image`: straight RGBA, 8 bits per channel, row-major, top row first, so a
  decoded JPEG or WebP passes to `@sdxc/raster` or to any encoder unchanged.
- **Recognition and size** come from `sniff` (`FF D8 FF` for JPEG, `RIFF` + `WEBP` for WebP)
  and `probe` (the `SOFn` frame header, or the `VP8 ` / `VP8L` / `VP8X` header), both
  synchronous and header-only.
- **Failures** use `ImageError`'s four codes; each package's message names the marker, chunk or
  stream at fault.
- **Format-specific results** are fields added to the returned `Image`: JPEG's `orientation`,
  WebP's `animated`.

### `@sdxc/jpeg`: classic JPEG, both directions

```ts
import { jpeg } from "@sdxc/jpeg"; // ImageCodec<JPEG.EncodeOptions>

let photo = await jpeg.decode(bytes); // Result<JPEG.Image, ImageError>
let card = await jpeg.encode(canvas.toImage(), { quality: 86 }); // Uint8Array
```

- **Format:** ITU T.81 in a JFIF or Exif (`APP1`) container. Nothing from the other "JPEG"
  standards.
- **`decode(bytes)`** reads baseline and progressive Huffman-coded images at 8-bit precision:
  grayscale, YCbCr with any sampling factors (4:4:4, 4:2:2, 4:2:0, 4:1:1), restart markers, and
  Adobe `APP14` CMYK/YCCK, which it converts to RGB. Alpha is always opaque. It returns the
  pixels as stored plus `orientation` (1–8) read from the Exif `APP1` segment, so a caller
  that displays the image can rotate it, and a caller that re-encodes it keeps the original
  bytes' meaning. An invalid marker, header or Huffman stream fails as `"corrupt"`; arithmetic
  coding, 12-bit and lossless JPEG fail as `"unsupported"`.
- **`encode(image, options?)`** writes a baseline JFIF file:
  - `quality` 1–100 scales the IJG luminance and chrominance tables, default 85.
  - `subsampling: "4:2:0" | "4:4:4"`, default `"4:2:0"`; 4:4:4 keeps small colored text sharp
    on cards.
  - Huffman tables optimized per image in a second pass, the libjpeg `optimize_coding`
    behavior, which saves several percent over the standard tables.
  - `progressive: true` writes a progressive scan script, as browsers show it sooner on slow
    connections.
  - Alpha is composited onto `options.background`, white by default, since JPEG has no alpha.
- **Out of scope:** arithmetic coding, 12-bit and lossless JPEG (all rare on the web), and
  writing Exif or ICC data.

### `@sdxc/webp`: decode first

```ts
import { webp } from "@sdxc/webp"; // ImageCodec, without `encode`

let artwork = await webp.decode(bytes); // Result<WebP.Image, ImageError>
```

- **`decode(bytes)`** reads the RIFF container, simple and extended (`VP8X`), and both codecs:
  - **VP8L** lossless: Huffman groups, color cache, and the four transforms (predictor, color,
    subtract-green, color-indexing).
  - **VP8** lossy: boolean entropy decoder, intra prediction, inverse DCT and Walsh–Hadamard
    transforms, the simple and normal loop filters, and YUV 4:2:0 to RGB conversion.
  - **`ALPH`**: raw or VP8L-compressed alpha with its filtering methods, merged into the
    lossy image.
- An animated WebP returns its first frame and sets `animated: true`, so a caller asking for a
  still image gets one.
- An invalid container, header or bitstream fails as `"corrupt"`, a file cut short as
  `"truncated"`.
- **`encode` waits** for a consumer. Link previews and every other output this repo writes
  take JPEG or PNG, and a VP8 lossy encoder (rate control, mode decision, quantizer search) is
  the largest piece of either package. When a page needs WebP output, VP8L lossless encode is
  the smaller first step, and adding it gives the `webp` codec its `encode`.

### First consumer

The blog's social cards for its app pages move from the scratchpad script into a blog command
(`sdxc run …`) built on `@sdxc/raster` and `@sdxc/font`, reading the artwork the site already
serves through `new Images([png, webp])` and writing each card with `jpeg.encode`, so the cards
are reproducible from the repository on any machine and in CI.

## Consequences

### Positive

- **Every image the web serves reads into a pixel buffer** in a Worker or a command line, with
  PNG, JPEG and WebP behind one `ImageCodec` contract, so `new Images([png, jpeg, webp])`
  decodes any of them by content.
- **Photographic cards stay small.** A card around an illustration ships as a JPEG a fraction
  of the PNG's size.
- **Consumers change nothing to accept the new formats**: a caller already on `Images` adds a
  codec to its list.
- **No WebAssembly and no native modules**, so the packages run in workerd, Bun, Node and
  browsers alike, and add kilobytes rather than megabytes to a Worker.
- **Reproducible assets.** Generated images come from TypeScript in the repo, with fonts the
  repo carries, instead of a script that depends on one machine's system fonts.

### Negative

- **Decoding is CPU work in JavaScript.** A 2400 × 1029 WebP or JPEG decodes in tens of
  milliseconds rather than the single digits of libjpeg-turbo or libwebp. That fits command
  lines and occasional Worker renders; a route that decodes large images on every request
  should cache its output.
- **Lossy decoders match the reference within rounding, not bit for bit.** Inverse DCT and
  color conversion implementations differ by ±1–2 per channel, so tests compare against
  reference decodes with a tolerance.
- **Two more packages to publish and document**, each with a README, a license, an npm
  bootstrap and a place on sdxc.dev.

### Neutral

- WebP encoding, JPEG XL and JPEG AI stay out until a consumer needs them.
- Color profiles (ICC) are read past and never applied, matching `@sdxc/png`.

## Implementation Plan

Both packages start after `@sdxc/image` exists and `@sdxc/png` is its first adapter
(ADR-225, steps 1–3).

1. **`@sdxc/jpeg` decode**: markers, Huffman decoding, baseline then progressive scans,
   dequantization, inverse DCT, upsampling, color conversion, Exif orientation, then `sniff`
   and `probe` on the frame header and the `jpeg` codec object. Tests decode
   the libjpeg-turbo and ImageMagick sample suites against PNG references with a tolerance.
2. **`@sdxc/jpeg` encode**: forward DCT, quantization, standard then optimized Huffman tables,
   subsampling, progressive scan script. Tests round-trip through `decode` and check the file
   against `decode` in a browser test (`*.browser.test.ts`) via `createImageBitmap`.
3. **`@sdxc/webp` decode**: container and VP8L first (self-contained, exact), then VP8 lossy
   and `ALPH`, then `sniff`, `probe` and the `webp` codec object. Tests use libwebp's conformance images against PNG references.
4. **Publish both** following the new-package checklist in `AGENTS.md`: description, license,
   root README row, `release:bootstrap`, trusted publisher, sdxc.dev group and a mention in the
   social-cards guide.
5. **Move the blog's app social cards** to a command on the packages and delete the scratchpad
   script.

## Alternatives Considered

### 1. WebAssembly builds of libjpeg-turbo and libwebp (jSquash, Squoosh codecs)

**Rejected because**: each codec adds hundreds of kilobytes of WebAssembly and an
instantiation cost to a Worker's cold start, the trade-off ADR-149 and ADR-151 made against
resvg for the same reason.

### 2. `sharp` or another native image library

**Rejected because**: native modules do not run in workerd, and the cards must render in a
Worker as well as on a developer machine.

### 3. Platform decoders (`createImageBitmap`, `OffscreenCanvas`)

**Rejected because**: Workers and Bun do not provide them, and their output varies with the
browser that runs them.

### 4. Cloudflare Images

**Rejected because**: it makes rendering a paid network call that a test cannot run offline,
for work a few thousand lines of TypeScript do locally.

### 5. JPEG and WebP inside `@sdxc/image`

**Rejected because**: `@sdxc/image` holds the contract only, and the repo gives each file
format its own package, so a consumer that reads only PNG never ships a VP8 decoder.

### 6. JPEG XL as the JPEG to support

**Rejected for now because**: no link-preview crawler reads it and browser support is still
returning, so it serves none of the consumers above. If a page wants it later, it becomes its
own `@sdxc/jxl` package, since it shares no bitstream with T.81.

## References

- [ITU-T T.81: JPEG baseline and progressive](https://www.w3.org/Graphics/JPEG/itu-t81.pdf)
- [JFIF 1.02](https://www.w3.org/Graphics/JPEG/jfif3.pdf)
- [RFC 9649: WebP Image Format](https://www.rfc-editor.org/rfc/rfc9649)
- [RFC 6386: VP8 Data Format and Decoding Guide](https://www.rfc-editor.org/rfc/rfc6386)
- [ADR-225: `@sdxc/image`, the codec contract](./ADR-225-image-codec-contract.md)
- [ADR-149: `@sdxc/png`](./ADR-149-png-package.md)
- [ADR-151: `@sdxc/raster`](./ADR-151-raster-package.md)
