/**
 * The pot of the kitchen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/** A large pot of stew on its trivet, with what it smells like. */
export function drawPot(): string[] {
	let sketch = new Sketch();
	sketch.each((x, y) => {
		if (y < 13 || y > 28 || Math.hypot((x - 15.5) / 11, (y - 17) / 12) > 1) return null;
		if (y < 16) return y === 13 ? "6" : "v";
		return band(
			(x - 15.5) / 11,
			[
				[-0.5, "6"],
				[0.4, "7"],
			],
			"8",
		);
	});
	sketch.fill(2, 17, 3, 3, "7").fill(27, 17, 3, 3, "7").fill(20, 6, 2, 9, "E");
	return outline(sketch).tile();
}

/** The pot, still warm. */
export const STEW: Bitmap = drawn(drawPot(), TOWN_PALETTE);
