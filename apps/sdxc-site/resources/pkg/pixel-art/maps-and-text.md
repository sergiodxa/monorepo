---
title: Draw maps and text with pixels
description: Join the tiles of a lake with its shores, write with pixel letters, and put a long text in a speech bubble of any size, all from a few small drawings.
section:
    title: Pixel art
    order: 1
order: 3
lastUpdated: 2026-12-31
outcomes:
    - "How to draw a map whose tiles join each other"
    - "How to write text with letters of your own"
    - "How to fit a dialog in a bubble that grows with it"
---

A map repeats a few tiles, and a dialog repeats a few letters. With
[`@sdxc/pixel-art`](/pkg/pixel-art) you draw each one once, and it works out which goes where. This
guide draws a lake and a speech bubble.

## Draw a lake once

`Autotile.from` takes one drawing of three by three tiles. Its corners, sides and middle are enough
for a lake of any shape:

```typescript {% title="app/services/art/map.ts" %}
import { Autotile, Bitmap } from "@sdxc/pixel-art";

const TILE = 16;
const PALETTES = { default: { sand: "#e0c080", water: "#3c68b4" } };

const LAKE = new Bitmap({ width: TILE * 3, height: TILE * 3, palettes: PALETTES })
	.rect(0, 0, TILE * 3, TILE * 3, "sand")
	.rect(6, 4, 36, 40, "water")
	.rect(4, 6, 40, 36, "water");

const WATER = Autotile.from(LAKE);

const SAND = new Bitmap({ width: TILE, height: TILE, palettes: PALETTES }) //
	.rect(0, 0, TILE, TILE, "sand");
```

## Paint the map

`tileAt` asks which places join, and answers the tile that meets them. `compose` puts every tile in
one image:

```typescript {% title="app/services/art/map.ts" %}
export function paintMap(map: ReadonlyArray<string>) {
	let isWater = (column: number, row: number) => map[row]?.[column] === "~";
	let pieces = map.flatMap((line, row) =>
		Array.from(line, (_, column) => ({
			bitmap: isWater(column, row) ? WATER.tileAt(column, row, isWater) : SAND,
			x: column * TILE,
			y: row * TILE,
		})),
	);
	let [first = ""] = map;
	return Bitmap.compose(
		{ width: first.length * TILE, height: map.length * TILE },
		pieces,
	);
}
```

`paintMap(["....", ".~~.", ".~~.", "...."])` is a small pond. `isWater` is also asked about places
outside the map. Here they are sand, so a lake closes at the border.

Where a lake turns around a corner of sand, pass one more tile as `inner`, with the bit of shore that
goes in each of its corners.

## Cut a tileset from an image

Tiles often come drawn together in one image. `tiles` cuts it, and answers each by its row and column:

```typescript {% title="app/services/art/tileset.ts" %}
import { Bitmap } from "@sdxc/pixel-art";
import { decode } from "@sdxc/png/decode";
import { unwrap } from "@sdxc/result";

export async function loadTileset(file: Uint8Array) {
	let image = unwrap(await decode(file).image());
	let tiles = unwrap(Bitmap.from(image)).tiles({ width: 16, height: 16, gap: 1 });
	return { grass: tiles[0]![0]!, path: tiles[0]![1]!, tree: tiles[1]![0]! };
}
```

`gap` is the space between tiles, and `margin` the space around all of them. A cell with nothing drawn
answers `true` in `isEmpty`, so you can skip it. A picture of every letter in equal cells is cut the same
way, to make the font below.

## Make a font

Each letter is a bitmap of any width. The `y` of its anchor is the line it stands on, so the tail of
the `g` hangs under it:

```typescript {% title="app/services/art/font.ts" %}
import { Bitmap, Font } from "@sdxc/pixel-art";

const PALETTES = { default: { ink: "#1c1830" } };

function letter(rows: string[], stands = rows.length) {
	return Bitmap.parse(rows, {
		palettes: PALETTES,
		keys: { "#": "ink" },
		anchor: { x: 0, y: stands },
	});
}

export const FONT = new Font({
	e: letter([".##.", "####", "#...", ".###"]),
	g: letter([".###", "#..#", ".###", "...#", ".##."], 3),
	o: letter([".##.", "#..#", "#..#", ".##."]),
	r: letter(["#.#", "##.", "#..", "#.."]),
	// one for each letter you use
});
```

## Fill a speech bubble

`write` breaks the lines to fit, and `stretch` makes the bubble as large as the text without changing
its corners:

```typescript {% title="app/services/art/bubble.ts" %}
import { Bitmap } from "@sdxc/pixel-art";

import { FONT } from "~/app/services/art/font";

const BOX = { maxWidth: 120, maxHeight: 24 };
const PADDING = 5;

const BUBBLE = Bitmap.parse(
	[
		".##.", //
		"#--#",
		"#--#",
		".##.",
	],
	{
		palettes: { default: { line: "#1c1830", paper: "#f8f0dc" } },
		keys: { "#": "line", "-": "paper" },
	},
);

export function bubbles(speech: string) {
	return FONT.pages(speech, BOX).map((page) => {
		let text = FONT.write(page, BOX);
		let size = {
			width: text.width + PADDING * 2,
			height: text.height + PADDING * 2,
		};
		return Bitmap.compose(size, [
			{ bitmap: BUBBLE.stretch({ ...size, edges: 1 }), x: 0, y: 0 },
			{ bitmap: text, x: PADDING, y: PADDING },
		]);
	});
}
```

`pages` cuts a long speech in parts that fit, one for each bubble. For a label that must stay in one,
`write` alone ends the text in `…` when the font has that letter.

A character the font lacks throws. Check a name a player typed with `FONT.has(name)`, or give the font
a `missing` bitmap to draw in its place.

## Where to go next

- [Draw pixel art in code](/pkg/pixel-art/guides/drawing) — shapes, palettes and icons as text.
- [Send game sprites as JSON](/pkg/pixel-art/guides/game-sprites) — animate characters over the map.
- [Turn an image into pixel art](/pkg/pixel-art/guides/from-images) — start from a photo.
- [`@sdxc/pixel-art`](/pkg/pixel-art) — every option of `Autotile` and `Font`.
