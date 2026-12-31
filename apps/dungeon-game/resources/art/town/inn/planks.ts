/**
 * The wood for mending the inn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { outline } from "../shapes";

/** Planks just cut, one on top of another, with a hammer on them. Two tiles wide. */
export function drawPlanks(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let [line, from] of [6, 3, 8].entries()) {
		let y = 24 - line * 6;
		sketch
			.fill(from, y, 50, 6, "f")
			.fill(from, y, 50, 1, "e")
			.fill(from, y + 5, 50, 1, "h");
		sketch.fill(from, y, 5, 6, "e").fill(from + 1, y + 2, 2, 2, "h");
	}
	sketch.fill(30, 7, 16, 3, "E").fill(26, 5, 5, 7, "7").fill(26, 5, 5, 1, "6");
	return outline(sketch);
}

/** The pile with a hammer on it. */
export const PLANKS: Bitmap = drawn(drawPlanks(), TOWN_PALETTE);
