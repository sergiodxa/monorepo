/**
 * The tent where companions sleep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A tent open to the front, with a bed on each side of the pole and a lantern inside. */
function drawTent(): Sketch {
	let [width, height] = [TILE * 3, TILE * 3];
	let sketch = new Sketch(height, width);
	sketch.each((x, y) => {
		let across = Math.abs(x - 47.5);
		let half = 5 + (y - 14) * 0.62;
		if (y < 14 || y > 88 || across > half) return null;
		let opening = (y - 34) * 0.6;
		if (across < opening - 1) return y > 70 ? "H" : "9";
		if (across < opening + 2) return "D";
		let fold = Math.sin(across * 0.5 + y * 0.05) * 0.5 + (x < 48 ? -0.4 : 0.4);
		if (y > 84) return "D";
		return band(
			fold,
			[
				[-0.5, "A"],
				[0.1, "B"],
				[0.6, "C"],
			],
			"D",
		);
	});
	sketch.fill(46, 4, 4, 14, "F").fill(46, 4, 1, 14, "E");
	for (let [left, isRed] of [
		[23, true],
		[52, false],
	] as const) {
		sketch
			.fill(left, 68, 21, 18, "0")
			.fill(left + 1, 69, 19, 5, "R")
			.fill(left + 1, 73, 19, 1, "V");
		sketch
			.fill(left + 1, 74, 19, 11, isRed ? "2" : "β")
			.fill(left + 1, 74, 19, 1, isRed ? "1" : "α");
		sketch.fill(left + 1, 82, 19, 3, isRed ? "4" : "δ");
	}
	sketch
		.fill(47, 32, 1, 10, "7")
		.fill(44, 42, 7, 9, "0")
		.fill(45, 43, 5, 7, "u")
		.fill(46, 44, 2, 4, "g");
	return ground(outline(sketch), 48, 88, 46, 7);
}

/** The tent, open, with its lantern lit. */
export const TENT: Bitmap = drawn(drawTent(), TOWN_PALETTE);
