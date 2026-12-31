# ADR-245: `@sdxc/gif` Reads and Writes Whole Frames

## Status

**Accepted** - 2026-12-31

## Context

- The sprites of `@sdxc/pixel-art` had no way out as one animated file.
- The codec contract of [ADR-225](./ADR-225-image-codec-contract.md) describes one image. GIF is the
  first format here whose main use is several.

## Decision

1. `gif` implements the contract with the first image of a file, so any registry takes it. `decode`
   stops reading there.
2. Animations are two more functions, `decodeAnimation` and `encodeAnimation`, each its own entry point
   as in [ADR-230](./ADR-230-codec-functions-are-subpath-exports.md). The contract stays as it is.
3. A frame is `{ image, duration }`, where `image` is everything seen at that moment. Rectangles,
   disposal and transparency between frames are how a file is stored, and stay inside the package.
4. `encodeAnimation` works out the smallest rectangle that changed, and joins equal frames.
5. A whole animation shares one palette. What stays still keeps its exact colors from frame to frame,
   so it does not flicker and is not stored again. A long video with many scenes loses some color.
6. Colors past the limit are chosen by `quantize` of `@sdxc/image`. Animations dither with a fixed
   pattern, since diffusing the error would make still areas move.
7. Times are milliseconds and follow what browsers do: 10 or less reads as 100, and nothing is
   written under 20.
8. `maxPixels` counts every frame together, since a small file can hold thousands.
9. It has no thread tasks. Decoding takes a few milliseconds, and the work yields by `budget`.
10. `@sdxc/pixel-art` and `@sdxc/gif` do not depend on each other. `toImage()` is all they share.

## Consequences

- An animated WebP or PNG can follow the same shape: `Frames` in, `Animation` out.
- A file whose frames had a palette each and more than 256 colors in all is written with fewer.
