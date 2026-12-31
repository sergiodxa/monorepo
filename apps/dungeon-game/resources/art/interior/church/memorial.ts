/**
 * The memorial of the church, where those who fell are remembered.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import { wax } from "./candle";

/** Where the candles of the memorial stand, by their left side and their height, in pixels. */
export const MEMORIAL_CANDLES: ReadonlyArray<readonly [x: number, height: number]> = [
	[5, 8],
	[88, 8],
];

/** The row of pixels where the ledge of the memorial begins, on which its candles stand. */
export const MEMORIAL_LEDGE = 55;

/**
 * The memorial, three tiles wide and two high: a slab of dark stone in a gilded frame, with gilded names in
 * two columns, over a ledge with a candle at each end. Each name is a few marks at this size.
 */
function drawMemorial(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 3)
		.fill(13, 1, 70, 54, "0")
		.fill(14, 2, 68, 52, "v")
		.fill(14, 2, 68, 1, "u")
		.fill(14, 2, 1, 52, "u")
		.fill(81, 3, 1, 51, "w")
		.fill(16, 4, 64, 50, "0")
		.fill(17, 5, 62, 49, "8")
		.fill(17, 5, 62, 1, "7")
		.fill(1, MEMORIAL_LEDGE - 1, 94, 9, "0")
		.fill(2, MEMORIAL_LEDGE, 92, 3, "R")
		.fill(2, MEMORIAL_LEDGE + 3, 92, 4, "l");
	sketch.each((x, y) => {
		let row = (y - 9) % 6;
		let line = Math.floor((y - 9) / 6);
		let column = x < 48 ? 0 : 1;
		let along = x - (column === 0 ? 22 : 51);
		let length = 12 + Math.floor(grain(line, column, 317) * 12);
		if (y < 9 || line > 6 || row > 1 || along < 0 || along >= length) return null;
		if (grain(along >> 1, line * 2 + column, 318) < 0.18) return null;
		return row === 0 ? "v" : "9";
	});
	for (let [x, height] of MEMORIAL_CANDLES) wax(sketch, x, MEMORIAL_LEDGE, height);
	return sketch;
}

/** The slab without its candles, whose flames move apart. */
export const MEMORIAL_SLAB: Bitmap = drawn(drawMemorial(), TOWN_PALETTE);
