/**
 * The return stone the shop shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { Sketch, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/** A return stone on a cushion: a smooth stone with a blue rune. */
export function drawStone(): Grid {
	let sketch = new Sketch().each((x, y) => {
		let cushion = Math.hypot((x - 15.5) / 13, (y - 24) / 5);
		let stone = Math.hypot((x - 15.5) / 8, (y - 16) / 7);
		if (stone < 1) return x + y < 27 ? "U" : band(x + y, [[36, "W"]], "X");
		if (cushion >= 1) return null;
		return y < 23 ? "2" : "4";
	});
	sketch
		.fill(15, 11, 2, 10, "!")
		.fill(12, 13, 2, 3, "!")
		.fill(18, 16, 2, 3, "!")
		.fill(13, 15, 6, 1, "?");
	sketch.fill(2, 25, 2, 3, "v").fill(28, 25, 2, 3, "v");
	return outline(sketch).tile();
}

/** The stone, for the top of a counter. */
export const RETURN_STONE: Bitmap = drawn(drawStone(), TOWN_PALETTE);
