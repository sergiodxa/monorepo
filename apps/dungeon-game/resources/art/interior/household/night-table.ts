/**
 * The table by a bed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { ground, outline } from "../../town/shapes";

import { beam } from "./beam";

/** A night table with a drawer, and on it a jug and a book left open face down. */
function drawNightTable(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	beam(sketch, 5, 34, 22, 22);
	sketch.fill(5, 55, 4, 5, "G").fill(23, 55, 4, 5, "G");
	sketch.fill(3, 27, 26, 8, "E").fill(3, 27, 26, 1, "e").fill(3, 34, 26, 1, "H");
	sketch
		.fill(8, 38, 16, 7, "H")
		.fill(9, 39, 15, 6, "E")
		.fill(9, 39, 14, 5, "F")
		.fill(14, 41, 4, 2, "v")
		.fill(8, 48, 16, 1, "H");
	sketch
		.fill(6, 18, 9, 12, "0")
		.fill(7, 17, 7, 12, "β")
		.fill(7, 19, 2, 9, "α")
		.fill(12, 18, 2, 11, "δ")
		.fill(8, 16, 5, 2, "δ")
		.fill(15, 20, 2, 5, "δ");
	sketch
		.fill(18, 26, 9, 5, "0")
		.fill(19, 25, 7, 4, "3")
		.fill(19, 25, 7, 1, "2")
		.fill(19, 29, 7, 1, "A");
	return ground(outline(sketch), 16, 60, 12, 4);
}

/** The table with what somebody left on it. */
export const NIGHT_TABLE: Bitmap = drawn(drawNightTable(), TOWN_PALETTE);
