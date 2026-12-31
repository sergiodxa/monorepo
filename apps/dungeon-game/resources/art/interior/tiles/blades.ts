/**
 * The blades on the wall of the smith.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/** Three blades hung on a board, two tiles by two. */
function drawBlades(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch
		.fill(3, 8, 58, 5, "F")
		.fill(3, 8, 58, 1, "E")
		.fill(3, 46, 58, 4, "F")
		.fill(3, 46, 58, 1, "E");
	for (let [x, light, shade, length] of [
		[10, "g", "6", 36],
		[29, "U", "7", 40],
		[48, "A", "v", 36],
	] as const) {
		sketch
			.fill(x + 1, 4, 3, 3, "v")
			.fill(x + 1, 7, 3, 6, "4")
			.fill(x - 3, 13, 11, 3, "v")
			.fill(x, 16, 3, length - 4, light)
			.fill(x + 3, 16, 2, length - 4, shade)
			.fill(x + 1, 12 + length, 3, 2, light);
	}
	return outline(sketch);
}

/** The board with its three blades. */
export const BLADES: Bitmap = drawn(drawBlades(), TOWN_PALETTE);
