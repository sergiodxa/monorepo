/**
 * The bench of the square and of the gardens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A bench, two tiles wide. */
function drawBench(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let x of [8, 51]) sketch.fill(x, 6, 5, 23, "8").fill(x, 6, 2, 23, "7");
	for (let y of [5, 10])
		sketch
			.fill(5, y, 54, 4, "F")
			.fill(5, y, 54, 1, "E")
			.fill(5, y + 3, 54, 1, "G");
	sketch.fill(4, 17, 56, 6, "E").fill(4, 19, 56, 1, "F").fill(4, 22, 56, 2, "G");
	return ground(outline(sketch), 32, 28, 30, 4);
}

/** The bench, seen from the front. */
export const BENCH: Bitmap = drawn(drawBench(), TOWN_PALETTE);
