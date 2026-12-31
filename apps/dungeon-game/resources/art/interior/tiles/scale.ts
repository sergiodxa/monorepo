/**
 * The balance where crystals are weighed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/** A balance of brass with a crystal on one plate and coins on the other. */
function drawScale(): Grid {
	let sketch = new Sketch()
		.fill(15, 5, 3, 21, "v")
		.fill(15, 5, 1, 21, "u")
		.fill(9, 26, 15, 3, "v")
		.fill(9, 26, 15, 1, "u")
		.fill(4, 7, 25, 2, "v")
		.fill(4, 7, 25, 1, "u")
		.fill(14, 3, 5, 3, "u");
	for (let [x, y] of [
		[1, 19],
		[21, 17],
	] as const) {
		sketch.fill(x, y, 10, 2, "v").fill(x + 1, y + 2, 8, 1, "w");
		for (let line = 0; line < y - 9; line++) {
			let spread = Math.floor((line / (y - 9)) * 4);
			sketch.fill(x + 4 - spread, 9 + line, 1, 1, "w").fill(x + 5 + spread, 9 + line, 1, 1, "w");
		}
	}
	sketch.fill(4, 13, 4, 6, "?").fill(5, 11, 2, 8, "!").fill(5, 11, 1, 6, "g");
	sketch.fill(23, 14, 6, 3, "v").fill(23, 14, 6, 1, "u").fill(24, 12, 4, 2, "u");
	return outline(sketch).tile();
}

/** The balance, for the top of a counter. */
export const SCALE: Bitmap = drawn(drawScale(), TOWN_PALETTE);
