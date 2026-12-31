/**
 * The lamp of the streets, whose glass is lit at dusk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A street lamp, one tile wide and three high. */
export function drawLamp(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE);
	sketch
		.fill(14, 34, 4, 50, "8")
		.fill(14, 34, 1, 50, "6")
		.fill(12, 42, 8, 3, "7")
		.fill(12, 66, 8, 3, "7");
	sketch.fill(9, 82, 14, 6, "8").fill(9, 82, 14, 2, "7").fill(11, 78, 10, 4, "7");
	sketch
		.fill(8, 14, 16, 20, "8")
		.fill(10, 17, 12, 14, "P")
		.fill(11, 18, 10, 12, "O")
		.fill(13, 21, 6, 8, "N");
	sketch
		.fill(15, 16, 2, 16, "8")
		.fill(6, 11, 20, 3, "7")
		.fill(9, 8, 14, 3, "8")
		.fill(13, 5, 6, 3, "7")
		.fill(8, 32, 16, 2, "7");
	return ground(outline(sketch), 16, 88, 12, 4);
}

/** The lamp by day. Its glass is what `litTiles` lights. */
export const LAMP: Bitmap = drawn(drawLamp(), TOWN_PALETTE);
