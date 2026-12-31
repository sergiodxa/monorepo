/**
 * The banners of the Guild's hall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/** A long banner of the Guild with a sword, one tile wide and two high. */
export function drawBanner(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		let across = Math.abs(x - 15.5);
		if (y < 5 || across > 11 || y > 50 - across * 0.8) return null;
		let isTrim = across > 9 || y > 47 - across * 0.8;
		if (isTrim) return "v";
		return band(
			x + ((y >> 2) % 2),
			[
				[10, "β"],
				[20, "γ"],
			],
			"δ",
		);
	});
	sketch.fill(3, 2, 26, 4, "F").fill(3, 2, 26, 1, "E").fill(1, 1, 3, 6, "v").fill(28, 1, 3, 6, "v");
	sketch
		.fill(14, 13, 4, 17, "g")
		.fill(16, 13, 2, 17, "U")
		.fill(15, 11, 2, 2, "g")
		.fill(10, 30, 12, 3, "v")
		.fill(14, 33, 4, 6, "w")
		.fill(14, 39, 4, 3, "u");
	return outline(sketch);
}

/** The banner on its wall. */
export const HALL_BANNER: Bitmap = drawn(drawBanner(), TOWN_PALETTE);
