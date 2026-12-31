/**
 * The apple tree of the gardens, whose fruit is what neighbors pick.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { drawOak } from "./oak";

/** Where the apples hang on a tree. */
const APPLES = [
	[24, 38],
	[36, 30],
	[52, 18],
	[62, 34],
	[74, 46],
	[44, 48],
	[31, 52],
	[58, 56],
	[47, 34],
	[70, 26],
] as const;

/** An apple tree, a leafy tree with red fruit and some of it on the grass. */
function drawAppleTree(): Sketch {
	let sketch = drawOak(1);
	for (let [x, y] of APPLES) {
		sketch.fill(x + 1, y, 4, 6, "0").fill(x, y + 1, 6, 4, "0");
		sketch
			.fill(x + 1, y + 1, 4, 4, "3")
			.fill(x + 1, y + 1, 3, 3, "2")
			.fill(x + 1, y + 1, 1, 1, "1");
	}
	for (let [x, y] of [
		[28, 88],
		[66, 84],
	] as const) {
		sketch
			.fill(x, y, 5, 5, "0")
			.fill(x + 1, y + 1, 3, 3, "3")
			.fill(x + 1, y + 1, 1, 1, "1");
	}
	return sketch;
}

/** The tree with its fruit, as large as an oak so both take the same ground. */
export const APPLE_TREE: Bitmap = drawn(drawAppleTree(), TOWN_PALETTE);
