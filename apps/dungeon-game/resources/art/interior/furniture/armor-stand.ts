/**
 * The armor somebody is making.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { ground, outline } from "../../town/shapes";

/** Armor half made on its stand. */
function drawArmorStand(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch
		.fill(14, 8, 4, 48, "F")
		.fill(14, 8, 1, 48, "E")
		.fill(7, 55, 18, 4, "F")
		.fill(7, 55, 18, 1, "E");
	sketch.fill(12, 5, 8, 5, "D");
	sketch.each((x, y) => {
		let across = x - 15.5;
		let half = y < 24 ? 12 : 12 - (y - 24) * 0.22;
		if (y < 14 || y > 42 || Math.abs(across) > half || (y < 18 && Math.abs(across) < 4))
			return null;
		if (y === 36 || y === 37) return "G";
		if (y > 37) return x % 5 === 0 ? "8" : "7";
		return band(
			across / half + (y - 26) * 0.02,
			[
				[-0.5, "g"],
				[0, "6"],
				[0.6, "7"],
			],
			"8",
		);
	});
	return ground(outline(sketch), 16, 58, 13, 4);
}

/** The armor on its stand. */
export const ARMOR_STAND: Bitmap = drawn(drawArmorStand(), TOWN_PALETTE);
