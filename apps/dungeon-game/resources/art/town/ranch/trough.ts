/**
 * The trough of the ranch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A long trough of wood with water up to its edge. */
function drawTrough(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let x of [7, 51]) sketch.fill(x, 20, 6, 9, "G").fill(x, 20, 2, 9, "F");
	sketch
		.fill(3, 8, 58, 17, "F")
		.fill(3, 8, 58, 2, "E")
		.fill(3, 24, 58, 1, "H")
		.fill(3, 18, 58, 1, "G")
		.fill(6, 10, 52, 6, "s")
		.fill(6, 10, 52, 1, "t")
		.fill(12, 12, 12, 1, "p")
		.fill(35, 13, 15, 1, "q");
	return ground(outline(sketch), 32, 28, 30, 3);
}

/** The trough, full. */
export const TROUGH: Bitmap = drawn(drawTrough(), TOWN_PALETTE);
