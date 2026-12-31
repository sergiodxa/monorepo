/**
 * The signpost where two streets meet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A signpost with two boards, one tile wide and two high. */
function drawSignpost(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.fill(14, 14, 4, 46, "F").fill(14, 14, 1, 46, "E").fill(17, 14, 1, 46, "H");
	sketch
		.fill(5, 18, 24, 9, "E")
		.fill(29, 20, 1, 5, "E")
		.fill(5, 26, 24, 1, "G")
		.fill(8, 21, 16, 1, "G")
		.fill(8, 23, 11, 1, "G");
	sketch
		.fill(3, 32, 24, 9, "F")
		.fill(2, 34, 1, 5, "F")
		.fill(3, 40, 24, 1, "H")
		.fill(7, 35, 15, 1, "H")
		.fill(7, 37, 10, 1, "H");
	return ground(outline(sketch), 16, 60, 11, 3);
}

/** The signpost with both boards. */
export const SIGNPOST: Bitmap = drawn(drawSignpost(), TOWN_PALETTE);
