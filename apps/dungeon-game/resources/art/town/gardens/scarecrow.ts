/**
 * The scarecrow of the gardens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A scarecrow, two tiles wide and three high: a straw head, a hat and an old coat on two sticks. */
function drawScarecrow(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	sketch
		.fill(30, 60, 4, 30, "F")
		.fill(30, 60, 1, 30, "E")
		.fill(6, 44, 52, 3, "F")
		.fill(6, 44, 52, 1, "E");
	sketch.each((x, y) => {
		let across = Math.abs(x - 31.5);
		if (y > 39 && y < 51 && across < 23 && across > 6) {
			return grain(x >> 1, y >> 1, 162) > 0.9
				? "ι"
				: band(
						y,
						[
							[42, "η"],
							[48, "θ"],
						],
						"ι",
					);
		}
		let half = 10 + (y - 40) * 0.16;
		if (y < 38 || y > 70 - (x % 5) || across > half) return null;
		if (x === 31) return "κ";
		return band(
			x - 31.5,
			[
				[-4, "η"],
				[5, "θ"],
			],
			"ι",
		);
	});
	for (let x of [3, 55]) {
		sketch
			.fill(x, 41, 6, 2, "u")
			.fill(x - 1, 44, 7, 1, "v")
			.fill(x, 47, 6, 2, "u");
	}
	sketch.fill(22, 55, 6, 6, "2").fill(22, 60, 6, 1, "4").fill(36, 48, 5, 5, "v");
	sketch.each((x, y) => {
		let far = Math.hypot(x - 31.5, y - 29);
		if (far < 10)
			return band(
				x - 31.5 + (grain(x, y, 163) - 0.5) * 3,
				[
					[-3, "B"],
					[5, "C"],
				],
				"D",
			);
		return null;
	});
	sketch.fill(27, 27, 3, 3, "9").fill(34, 27, 3, 3, "9");
	for (let x = 27; x < 37; x += 2) sketch.fill(x, 34, 1, 2, "H");
	sketch.fill(27, 35, 10, 1, "H").fill(23, 38, 18, 3, "3").fill(23, 40, 18, 1, "4");
	sketch
		.fill(16, 19, 32, 4, "v")
		.fill(16, 19, 32, 1, "u")
		.fill(16, 22, 32, 1, "w")
		.fill(22, 9, 20, 10, "v")
		.fill(22, 9, 5, 10, "u")
		.fill(37, 9, 5, 10, "w")
		.fill(24, 7, 14, 2, "v")
		.fill(22, 16, 20, 3, "4");
	return ground(outline(sketch), 32, 90, 14, 4);
}

/** The scarecrow on its two sticks. */
export const SCARECROW: Bitmap = drawn(drawScarecrow(), TOWN_PALETTE);
