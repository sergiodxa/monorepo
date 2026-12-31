/**
 * The sacks of the shop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { ground, outline } from "../../town/shapes";

/** An open sack of grain. */
function drawSack(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		let across = Math.abs(x - 15.5);
		if (y > 27 && y < 37 && Math.hypot(across / 9, (y - 32) / 4) < 1) {
			if (y < 32) return "f";
			return grain(x, y, 219) < 0.4 ? "v" : "u";
		}
		let half = 9 + Math.sin(((y - 32) / 28) * Math.PI) * 4;
		if (y < 32 || y > 60 || across > half) return null;
		if (y < 38) return x < 15 ? "A" : "B";
		return band(
			x + grain(x >> 1, y >> 1, 220) * 3,
			[
				[9, "B"],
				[21, "C"],
			],
			"D",
		);
	});
	return ground(outline(sketch), 16, 60, 14, 4);
}

/** The sack, open. */
export const SACK: Bitmap = drawn(drawSack(), TOWN_PALETTE);
