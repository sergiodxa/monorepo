/**
 * The way into the Guild and the church.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The way into a great building: two leaves under a stone arch, three tiles by three. */
function drawPortal(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	sketch.each((x, y) => {
		let far = Math.hypot(x - 47.5, Math.min(0, y - 48));
		if (far > 33) return null;
		if (far > 32) return "0";
		if (far > 23) {
			let along = y < 48 ? (Math.atan2(48 - y, x - 47.5) / Math.PI) * 9 : ((y - 48) / 10) % 1;
			if (along % 1 < 0.09) return "Y";
			return band(
				far,
				[
					[24.5, "X"],
					[30, y < 48 || x < 48 ? "U" : "V"],
				],
				"W",
			);
		}
		if (far > 22 || x === 47 || x === 48) return "0";
		let isBand = (y > 48 && y < 52) || (y > 78 && y < 82);
		if (isBand) return y === 49 || y === 79 ? "7" : "8";
		return band(
			(x + 2) % 6,
			[
				[1, "H"],
				[2, "E"],
			],
			"F",
		);
	});
	for (let x of [42, 50]) sketch.fill(x, 62, 4, 6, "0").fill(x + 1, 63, 2, 4, "u");
	sketch
		.fill(42, 13, 12, 12, "0")
		.fill(43, 14, 10, 10, "v")
		.fill(43, 14, 10, 2, "u")
		.fill(46, 17, 4, 4, "w");
	sketch.fill(12, 91, 72, 4, "V").fill(12, 91, 72, 1, "U").fill(12, 95, 72, 1, "0");
	return sketch;
}

/** The way in with both leaves shut. */
export const PORTAL: Bitmap = drawn(drawPortal(), TOWN_PALETTE);
