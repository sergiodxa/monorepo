# ADR-001: Figures Built from Volumes, Drawn Ahead of Time

## Status

**Accepted** - 2026-12-28

## Background

The game is isometric pixel art with a camera that does not rotate. Every figure needs five poses in four
directions, and the catalog of monsters, equipment and environments is meant to grow for as long as the game
does.

## Context

Two ways of drawing were tried first and set aside: figures from flat shapes, which looked like tubes, and
grids of letters for each pixel, which made every direction a drawing of its own. Neither gave the figures
weight. `@sdxc/raster` draws smooth two-dimensional shapes, so it has no part in this.

## Decision

- **A figure is one build of simple volumes**: ellipsoids, capsules and boxes, posed by a small rig.
- **Code turns it into pixels**: for each pixel it finds the volume that is seen, measures the light and picks
  one of the five tones of its material, then adds the black outline and removes lone pixels. Eyes and mouths
  are placed by hand.
- **It runs ahead of time**: `sdxc run art` writes the sheets in `resources/art/atlas/`, which are kept in the
  repository. The browser only copies pictures from them.
- **The rest of the game asks for pictures by what they show**, through `Art` in `resources/art/types.ts`.
- **The renderer stays inside the game** until another one needs it.

## Consequences

### Positive

- A new pose or direction needs no new drawing, and equipment or an evolution is more volumes on the same build.
- An environment can recolor a figure by changing its tones.

### Negative

- A change to a drawing is not seen until the sheets are written again; a test fails when they are out of date.
- Fine detail smaller than a volume has to be placed by hand.

### Neutral

- The light of the dungeon is not in the sheets: the screen adds it over them.

## Alternatives Considered

- **Drawing the volumes in the browser**: smaller to download, but each figure would take a while to appear.
- **A 3D engine at the size of the pixels**: more to load, and its edges flicker as figures move.
