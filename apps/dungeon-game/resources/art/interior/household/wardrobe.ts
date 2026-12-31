/**
 * The wardrobe of a bedroom.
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

/** A wardrobe two tiles wide, with a cornice, two doors with panels and knobs of brass. */
function drawWardrobe(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	beam(sketch, 5, 14, 54, 74);
	sketch
		.fill(2, 7, 60, 7, "F")
		.fill(2, 7, 60, 2, "e")
		.fill(2, 12, 60, 2, "G")
		.fill(6, 86, 8, 5, "G")
		.fill(50, 86, 8, 5, "G");
	for (let left of [8, 33]) {
		sketch.fill(left, 18, 23, 58, "G");
		beam(sketch, left + 1, 19, 21, 56);
		for (let [top, height] of [
			[23, 18],
			[46, 25],
		] as const) {
			sketch
				.fill(left + 4, top, 15, height, "H")
				.fill(left + 5, top + 1, 14, height - 1, "E")
				.fill(left + 5, top + 1, 13, height - 2, "F")
				.fill(left + 7, top + 3, 9, height - 6, "E")
				.fill(left + 7, top + 3, 9, 1, "e");
		}
	}
	sketch.fill(31, 18, 2, 58, "H");
	for (let x of [28, 34]) sketch.fill(x, 43, 2, 4, "v").fill(x, 43, 2, 1, "u");
	sketch.fill(7, 79, 50, 6, "G").fill(7, 79, 50, 1, "E").fill(29, 81, 6, 2, "v");
	return ground(outline(sketch), 32, 90, 29, 4);
}

/** The wardrobe, shut. */
export const WARDROBE: Bitmap = drawn(drawWardrobe(), TOWN_PALETTE);
