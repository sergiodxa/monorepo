# ADR-229: Image Transforms, Analysis and Metadata Live in `@sdxc/image`, and WebP Encodes

## Status

**Accepted** - 2026-12-13

## Background

With PNG, JPEG and WebP decoding, a resizer ([ADR-227](./ADR-227-platform-layer-threads-and-resize.md))
and PNG and JPEG encoding, the packages cover decode, resize, encode. Real inputs need more:
phone photos carry their rotation in EXIF and their colors in a Display P3 or CMYK profile,
`fit: "cover"` cuts every photo at its center, cards need sharpening after a downscale and blurred
backdrops, a card's theme comes from its photo, and PNG output is far larger than it needs to be.
WebP can be read but not written.

ADR-227 planned resizing as a new `@sdxc/resize` package. A name like `@sdxc/transform` or
`@sdxc/resize` is too generic for what are operations on one package's `Image`.

## Decision

### 1. Operations on images are subpaths of `@sdxc/image`

Each operation takes an `Image` or a `DecodedImage` and returns a `DecodedImage`, so operations
nest, stream where the operation allows, take `{ signal, budget }`, slice their work, and fail
through the readers instead of throwing ([ADR-226](./ADR-226-fast-sliced-streaming-image-codecs.md)).

| Entry point             | Contents                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------- |
| `@sdxc/image/resize`    | `resize` with `lanczos3`, `mitchell`, `box`, `bilinear`; `fit` modes. Replaces the planned `@sdxc/resize` |
| `@sdxc/image/transform` | geometry, filters, tone, color, quantization (below)                                                      |
| `@sdxc/image/analyze`   | functions returning data instead of pixels (below)                                                        |

```ts
import { resize } from "@sdxc/image/resize";
import { orient, smartCrop, sharpen, toSRGB } from "@sdxc/image/transform";
import { dominantColor, thumbhash } from "@sdxc/image/analyze";

let photo = toSRGB(orient(jpeg.decode(response.body)));
let card = sharpen(resize(smartCrop(photo, { aspect: 1 }), { width: 420 }));
let accent = await dominantColor(card);
return new Response(webp.encode(card, { quality: 82 }).stream());
```

`@sdxc/image/transform`:

- **Geometry:** `crop`, `extend` (pad onto a color), `rotate` (90, 180, 270), `flip`, `flop`,
  `orient` (applies the EXIF orientation from the decode's info), `trim` (crops uniform borders),
  and `smartCrop` (chooses the crop with the most detail, by edge energy, saturation and skin
  tones, so `cover` keeps the subject).
- **Filters:** `blur` (Gaussian, a sliding window that streams), `sharpen` (unsharp mask).
- **Tone:** `grayscale`, `modulate` (brightness, saturation, hue), `contrast`, `gamma`, `invert`,
  `tint`, `duotone`, `normalize` (auto levels).
- **Color:** `flatten` (alpha onto a background), `toSRGB` (converts through the image's ICC
  profile: matrix and curve profiles such as Display P3 and Adobe RGB, and CMYK lookup-table
  profiles).
- **Quantization:** `quantize({ colors, dither })` reduces an image to at most 256 colors with
  optional Floyd–Steinberg dithering; the PNG encoder writes any image of 256 colors or fewer as
  an indexed PNG.

`@sdxc/image/analyze`: `dominantColor`, `palette`, `averageColor`, `histogram`, `isOpaque`,
`blurhash`, `thumbhash`, `perceptualHash` (with a distance function for finding duplicates).

### 2. Metadata is part of the codec contract

- `ImageInfo` gains `orientation` (1–8), and `metadata` with the raw `exif`, `icc` and `xmp`
  bytes the file carries. The JPEG (APP1, APP2, Adobe APP14), WebP (`EXIF`, `ICCP`, `XMP `) and
  PNG (`eXIf`, `iCCP`, `iTXt` XMP) decoders fill it.
- Encoders write no metadata unless asked: `encode(image, { metadata: "keep" })` copies the ICC
  profile and EXIF (with GPS removed) from a `DecodedImage` source. So uploads lose location and
  camera data by default.

### 3. `@sdxc/webp` encodes

`webp.encode(image, { quality, lossless, effort })` writes lossy VP8 (with an alpha channel
compressed losslessly) or lossless VP8L. Like the other encoders it returns an `EncodedImage`,
streams, slices, and is benchmarked against the fastest pure-JavaScript encoder and libwebp's
`cwebp` for reference.

## Consequences

### Positive

- One package and one contract cover reading, changing, analysing and writing images; callers
  install `@sdxc/image` and the formats they need.
- Photos come out upright and in the right colors, and uploads drop location data by default.
- WebP output, and much smaller PNGs through quantization.

### Negative

- `@sdxc/image` grows from a contract into a library; its root entry stays the contract, so
  codecs that import it pull in none of the operations.
- A CMYK and ICC implementation is a color-management engine to maintain.

### Neutral

- ADR-227's `@sdxc/resize` package is replaced by `@sdxc/image/resize`; `@sdxc/threads` stays a
  package, since it runs any job.

## Alternatives Considered

### 1. One package per operation family (`@sdxc/resize`, `@sdxc/transform`)

The names are too generic for the npm scope, and every family shares the same row and band
machinery from `@sdxc/image`.

### 2. A chaining builder (`pipeline(image).resize().sharpen()`)

Nesting functions already composes, keeps each operation tree-shakable, and needs no builder
state. A builder can be added later on top.
