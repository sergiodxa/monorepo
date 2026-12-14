# ADR-228: Raster Keeps Float Pixel Storage

## Status

**Accepted** - 2026-12-13

## Background

`@sdxc/raster` stores its canvas as premultiplied 32-bit floats and turns them into bytes only
when the image is read. A speed pass on the social-card workload brought a whole 1200 × 630 card
to about 20 ms on Bun and Node, against about 9 ms for native Skia. Storing pixels as
premultiplied 8-bit values was identified as the next large speed gain: a quarter of the memory
traffic per blend, and integer math throughout.

## Decision

The canvas keeps premultiplied float storage. Speed work on raster stays within it.

- Every blend, layer and mask composites without rounding to bytes in between, so stacked
  translucent fills, gradients under masks and nested layers come out the same however many
  steps produce them. Output is quantized once, in `toImage()`.
- Optimizations that keep this contract remain open: fast paths for opaque fills, lookup tables,
  work limited to drawn areas, caching per image, and running the whole render on a worker
  ([ADR-227](./ADR-227-platform-layer-threads-and-resize.md)).

## Consequences

### Positive

- The documented guarantee holds: no accumulated rounding, so complex cards keep smooth
  gradients and exact translucency.

### Negative

- Raster stays roughly 2× slower than native Skia on a full card, and a canvas costs 16 bytes per
  pixel (about 12 MB for 1200 × 630).

## Alternatives Considered

### 1. Premultiplied 8-bit storage

Faster and four times smaller, as browsers' software rasterizers do, but each step rounds, so
translucent layers band and drift. Rejected to keep output exact.

### 2. Both, chosen per canvas

Two storage formats double every blending path and its tests for one option most callers would
never set.
