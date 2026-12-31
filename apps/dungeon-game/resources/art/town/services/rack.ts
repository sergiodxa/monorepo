/**
 * The rack of weapons of the yard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A rack with a sword, an axe and a staff. */
function drawRack(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch
		.fill(6, 22, 52, 5, "F")
		.fill(6, 22, 52, 1, "E")
		.fill(6, 48, 52, 5, "F")
		.fill(6, 48, 52, 1, "E");
	sketch
		.fill(6, 14, 5, 46, "F")
		.fill(6, 14, 1, 46, "E")
		.fill(53, 14, 5, 46, "F")
		.fill(53, 14, 1, 46, "E");
	sketch
		.fill(17, 8, 4, 32, "6")
		.fill(17, 8, 1, 32, "g")
		.fill(14, 40, 10, 3, "v")
		.fill(18, 43, 2, 9, "G");
	sketch
		.fill(31, 8, 2, 44, "G")
		.fill(26, 10, 5, 13, "7")
		.fill(25, 11, 1, 11, "g")
		.fill(33, 12, 3, 7, "7");
	sketch.fill(44, 12, 3, 40, "E").fill(43, 6, 5, 6, "!").fill(44, 6, 2, 2, "g");
	return ground(outline(sketch), 32, 59, 30, 4);
}

/** The rack with its three weapons. */
export const RACK: Bitmap = drawn(drawRack(), TOWN_PALETTE);
