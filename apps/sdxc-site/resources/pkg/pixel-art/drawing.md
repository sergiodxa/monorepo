---
title: Draw pixel art in code
description: Draw a slime pixel by pixel with named colors, give it other palettes and an outline, enlarge it with sharp edges, and serve it as a PNG from a Worker.
section:
    title: Pixel art
    order: 1
order: 1
lastUpdated: 2027-01-01
outcomes:
    - "How to draw with shapes, single pixels and rows of text"
    - "How to change the colors of a drawing with a palette"
    - "How to enlarge it and serve it as a PNG"
---

Pixel art needs every pixel to be exactly the color you chose. A normal canvas smooths its edges.
[`@sdxc/pixel-art`](/pkg/pixel-art) draws only whole pixels, in colors you name. This guide draws a
slime and serves it as an image.

## Install the packages

```bash
npm add @sdxc/pixel-art @sdxc/png
```

## Draw with named colors

Colors live in `palettes.default`. Every drawing method takes one of those names, and TypeScript
rejects any other:

```typescript {% title="app/services/art/slime.ts" %}
import { Bitmap } from "@sdxc/pixel-art";

const PALETTES = {
	default: { body: "#86b43c", light: "#b8dc70", eye: "#1c3a18", edge: "#2f5b2a" },
	red: { body: "#e8603c", light: "#f89868", edge: "#701c20" },
};

export function slime() {
	return new Bitmap({
		width: 16,
		height: 16,
		anchor: { x: 8, y: 15 },
		palettes: PALETTES,
	})
		.ellipse(2, 5, 12, 10, "body")
		.rect(4, 6, 3, 2, "light")
		.set(6, 10, "eye")
		.set(9, 10, "eye")
		.outline("edge");
}
```

The `anchor` is the point that goes where you put the drawing. Here it is the floor under the slime,
so a taller monster with its own anchor stands on the same floor.

Drawing methods change the bitmap they are called on, `outline` included. Call `clone()` first to keep
the original. `set` takes whole pixels and throws for `1.5`, while shapes go to the nearest pixel.

## Change its colors

A palette lists only what it changes, so `red` keeps the eyes of `default`:

```typescript
let red = slime().recolor("red");
let blue = slime().recolor({ body: "#64a0ec", light: "#a0ccf8" });
```

When you have only the base color, `ramp` finds its shadows and lights:

```typescript
import { ramp } from "@sdxc/pixel-art";

let [edge, , body, light] = ramp("#64a0ec");
let blue = slime().recolor({ edge, body, light });
```

For passing effects, `tint("#8040c0")` moves every color toward one, and `silhouette("#ffffff")`
paints the whole drawing in it.

## Draw small things as text

An icon is often easier to see as rows of text. `keys` says which color each letter is, and a dot is
transparent:

```typescript {% title="app/services/art/heart.ts" %}
import { Bitmap } from "@sdxc/pixel-art";

export const HEART = Bitmap.parse(
	[
		".rr.rr.", //
		"rwrrrrr",
		"rrrrrrr",
		".rrrrr.",
		"..rrr..",
		"...r...",
	],
	{
		palettes: { default: { blood: "#d83048", shine: "#f8a0a8" } },
		keys: { r: "blood", w: "shine" },
	},
);
```

## See it while you draw

`render` draws what a file exports, whether it is a drawing or a function that makes one. With
`--watch` it draws again each time you save, so keep the picture open beside your code:

```bash
sdxc pkg pixel-art render app/services/art/slime.ts -o slime.png --scale 16 --watch
```

Add `--palette red` to see it in other colors. A sprite can go to a `.gif`, and a font writes what you
pass in `--text`. It needs [the sdxc command](/docs/getting-started/the-sdxc-command), and
[Bun](https://bun.sh) when your files use import aliases such as `~/app`.

## Serve it as a PNG

`scale` turns each pixel into a square, and `toImage` gives the pixels to the encoder:

```typescript {% title="app/http/controllers/slime-image.ts" %}
import { encode } from "@sdxc/png/encode";
import { createAction } from "remix/router";

import { slime } from "~/app/services/art/slime";
import routes from "~/routes/web";

export default createAction(routes.slimeImage, () => {
	return new Response(encode(slime().scale(16).toImage()).stream(), {
		headers: {
			"Content-Type": "image/png",
			"Cache-Control": "public, max-age=86400",
		},
	});
});
```

To show a small image larger on a page, give it `image-rendering: pixelated` in CSS and the browser
keeps the edges sharp.

## Check it in a test

`get` returns the name of a color, so a test reads like the drawing:

```typescript {% title="app/services/art/slime.test.ts" %}
import { expect, test } from "vitest";

import { slime } from "~/app/services/art/slime";

test("the slime has two eyes and an empty corner", () => {
	let drawing = slime();
	expect(drawing.get(6, 10)).toBe("eye");
	expect(drawing.get(9, 10)).toBe("eye");
	expect(drawing.get(0, 0)).toBeNull();
});
```

## Where to go next

- [Send game sprites as JSON](/pkg/pixel-art/guides/game-sprites) — animate the slime in the
  browser with art that comes from the server.
- [Draw maps and text with pixels](/pkg/pixel-art/guides/maps-and-text) — water with its shores,
  and dialogs with letters of your own.
- [Turn an image into pixel art](/pkg/pixel-art/guides/from-images) — with its colors or yours.
- [`@sdxc/gif`](/pkg/gif) — save the frames of a sprite as an animated GIF.
- [Draw charts as PNG images](/docs/content-and-feeds/png-charts) — smooth lines and text.
- [`@sdxc/pixel-art`](/pkg/pixel-art) — every drawing method and transformation.
