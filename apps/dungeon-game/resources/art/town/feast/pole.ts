/**
 * The poles the lanterns of a feast hang from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A pole with ribbons around it, one tile wide and three high. */
export function drawPole(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE);
	sketch.fill(14, 8, 4, 78, "F").fill(14, 8, 1, 78, "E").fill(17, 8, 1, 78, "G");
	for (let [index, key] of ["2", "v", "β", "J"].entries()) {
		for (let turn of [0, 1]) sketch.fill(13, 16 + index * 9 + turn * 36, 6, 3, key);
	}
	sketch.fill(13, 3, 6, 6, "v").fill(13, 3, 2, 2, "u").fill(10, 84, 12, 5, "8");
	return ground(outline(sketch), 16, 88, 11, 4);
}

/** The pole with its ribbons. */
export const FEAST_POLE: Bitmap = drawn(drawPole(), TOWN_PALETTE);
