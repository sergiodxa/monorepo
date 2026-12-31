/**
 * The flower somebody takes care of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { outline } from "../../town/shapes";

import { FLOOR_COLORS } from "./colors";

/** A flower that found its way between two slabs, and a small can to water it. */
export function drawFlower(): Bitmap {
	let sketch = new Sketch();
	sketch.stamp(
		[
			"...mm...",
			".mmMmmm.",
			".mMyyMm.",
			"mmyyYymm",
			".mMyYMm.",
			".mmmMmm.",
			"...gm...",
			"...g..g.",
			".g.gGgg.",
			".gggGg..",
			"..ggG...",
			"...gG...",
		],
		5,
		10,
	);
	sketch.stamp(
		[
			"...bbbb.....",
			"..b....b....",
			".bSbbbbb..bb",
			".bSbbbbB.bb.",
			".bSbbbbBbb..",
			".bbbbbbBb...",
			".bbbbbBB....",
			".BBBBBBB....",
		],
		17,
		17,
	);
	outline(sketch);
	return drawn(
		sketch.each((x, y) => {
			let isUnder = Math.hypot((x - 23) / 8, (y - 26) / 2.4) < 1;
			let isEarth = Math.hypot((x - 9) / 6, (y - 23) / 2.6) < 1;
			return sketch.grid()[y]![x] === "." && (isUnder || isEarth) ? "_" : null;
		}),
		FLOOR_COLORS,
	);
}
