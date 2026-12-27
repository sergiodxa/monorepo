# ADR-005: Canvases That Come Back

## Status

**Accepted** - 2026-12-27

## Background

After hours open in Safari, the game showed a black map and no character, while its status and its menus
still worked. Saving and loading the page was the only way out.

## Context

The game paints about 1,100 canvases once and copies from them in every frame. Safari keeps their pixels
in its graphics process. When that process ends, as it does when it stops answering, every canvas comes
back empty. Safari sends no event, `isContextLost` does not exist there, and a context that is painted
again keeps settings its new process never heard of, so it paints in black. Chrome does tell, and gives
canvases back empty over half a second.

Measured on 2026-12-27: the painted drawings of a playthrough take 40 MB, and 4 to 6 MB as runs of equal
pixels. Reading one pixel once a second changes neither the time of a frame nor the frames in a second.

## Decision

`resources/art/keeper.ts` knows how to paint every canvas again, in place, so nothing that holds one has
to change.

- A drawing others copy from is made with `KEEPER.picture(width, height, paint)`. `showPixels` does it with
  a packed copy of its pixels; one put together from others does it again from them.
- The threads that paint send the packed copy with the pixels, through `handOver`. The page paints the pixels that
  arrive and keeps only the copy, since packing a whole stratum there took up to 20 ms, more than a frame.
- A canvas of a screen or of the frame is handed to `KEEPER.view(canvas, paint)`, and is painted after all
  the drawings. One that is painted whole in every frame needs no `paint`.
- The loop of the page calls `KEEPER.look(now)`. It reads one pixel of its own each second, and at once after
  the page was away; where the browser tells, it waits until every canvas was given back.
- Setting the size of a canvas is what gives its context every setting anew.

Asking for canvases kept outside the graphics process (`willReadFrequently`) would also keep the pixels, but
every copy would then travel between processes in every frame.

## Consequences

### Positive

- The game comes back by itself within a second, with the trip and the menu where they were.

### Negative

- A canvas made in any other way stays empty after a loss, so each new one has to go through the keeper.
- Bringing everything back holds one frame for about a tenth of a second.

### Neutral

- The greens are painted by a WebGL canvas, which is made anew instead of painted again.
