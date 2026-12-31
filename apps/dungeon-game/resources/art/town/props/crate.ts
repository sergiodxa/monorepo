/**
 * The crate that stands by the shops and in the rooms with a counter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A wooden crate, one tile wide and two high. */
export function drawCrate(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.fill(3, 32, 26, 9, "E").fill(3, 41, 26, 20, "F");
	for (let x of [9, 16, 22]) sketch.fill(x, 33, 1, 8, "F").fill(x, 42, 1, 18, "G");
	sketch.each((x, y) =>
		x > 5 && x < 26 && y >= 44 && y < 58 && Math.abs((x - 4) * 0.6 - (y - 44)) < 2 ? "E" : null,
	);
	sketch
		.fill(3, 41, 26, 3, "E")
		.fill(3, 57, 26, 4, "E")
		.fill(3, 60, 26, 1, "G")
		.fill(3, 41, 3, 20, "E")
		.fill(26, 41, 3, 20, "G");
	return ground(outline(sketch), 17, 60, 16, 4);
}

/** The crate, closed. */
export const CRATE: Bitmap = drawn(drawCrate(), TOWN_PALETTE);
