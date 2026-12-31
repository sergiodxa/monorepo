/**
 * The well in the square.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** The well, two tiles wide and three high, with its roof and its bucket. */
function drawWell(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	sketch.each((x, y) => {
		let across = (x - 31.5) / 25;
		let rim = Math.hypot(across, (y - 66) / 9);
		if (rim < 0.72)
			return band(
				y,
				[
					[63, "9"],
					[68, "t"],
				],
				"s",
			);
		if (rim < 1) return x < 34 ? "U" : "V";
		if (Math.abs(across) >= 1 || y < 66) return null;
		let bottom = 82 + Math.sqrt(1 - across ** 2) * 9;
		if (y > bottom) return null;
		let row = Math.floor((y - Math.sqrt(1 - across ** 2) * 9) / 6);
		let joint = (Math.round(Math.asin(across) * 14) + row * 5 + 70) % 10 === 0;
		if (joint || Math.floor(y - Math.sqrt(1 - across ** 2) * 9) % 6 === 0) return "Y";
		return band(
			across,
			[
				[-0.3, "V"],
				[0.4, "W"],
			],
			"X",
		);
	});
	for (let x of [8, 51])
		sketch
			.fill(x, 26, 5, 42, "F")
			.fill(x, 26, 1, 42, "E")
			.fill(x + 4, 26, 1, 42, "H");
	sketch.fill(12, 38, 40, 3, "F").fill(12, 38, 40, 1, "E").fill(31, 41, 1, 12, "C");
	sketch
		.fill(26, 52, 12, 10, "F")
		.fill(26, 52, 12, 2, "7")
		.fill(26, 58, 12, 2, "7")
		.fill(26, 54, 2, 8, "E");
	sketch.each((x, y) => {
		let slope = y - 8 - Math.abs(x - 31.5) * 0.18;
		if (x < 3 || x > 60 || slope < 0 || slope > 21) return null;
		if (slope < 3) return "β";
		if (slope > 19) return "ε";
		let row = Math.floor(slope / 6);
		if (Math.floor(slope) % 6 === 0 || (x + row * 4) % 8 === 0) return "δ";
		return band(grain((x + row * 4) >> 3, row, 98), [[0.3, "β"]], "γ");
	});
	return ground(outline(sketch), 32, 88, 30, 7);
}

/** The well with its roof, whose foot takes the two tiles of its lower row. */
export const WELL: Bitmap = drawn(drawWell(), TOWN_PALETTE);
