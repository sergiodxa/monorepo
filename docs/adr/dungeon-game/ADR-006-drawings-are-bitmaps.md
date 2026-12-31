# ADR-006: Drawings Are Bitmaps

## Status

**Accepted** - 2026-12-31

## Background

The game wrote its drawings as rows of palette keys next to a palette, and had helpers of its own to recolor, mirror,
cut and paint them. `@sdxc/pixel-art` does the same with the `Bitmap` and `Sprite` classes.

## Context

A drawing with four coats was worked out four times, since its rows and its colors traveled together. Modules held up to
dozens of drawings each. The art had to stay the same to the last pixel, and nothing could make a button answer later.

## Decision

- Every drawing is a `Bitmap`, or a `Sprite` when it has frames, sides or poses. Whatever shows one takes a `Plate`.
- Each sprite has a file with its bitmaps, and so does each bitmap that belongs to no sprite.
- The builders of shapes keep working on rows and end in a bitmap: setting pixels one by one takes three times as long.
- A piece set in a larger drawing, such as the crown of a statue or a leaf on a floor, is a bitmap in the palette of that
  drawing. `Sketch.stamp` sets it by the keys it was read by, so the pieces of one place share its palette module.
- Rows stay where they are strokes or patterns and not drawings: eyes and mouths inside a figure, letters and runes, the
  order of the shades of a stair, and the legs of whoever rides, which wear the palette of the character.
- What is read from a bitmap to draw it (runs of a color, paths) is kept by bitmap, so whoever draws often holds on to
  one instead of making it again.

## Consequences

- Another coat of a creature costs 0.12 ms where it cost 11 ms.
- The JavaScript of the game grows, since the page and its two painting workers each carry the package.
- `app/test/golden.ts` prints a mark of every painted drawing, to compare the art before and after a change that should
  not alter it.
