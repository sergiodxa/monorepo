/**
 * The bed of the larger homes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { ground, outline } from "../../town/shapes";
import { beam } from "../household/beam";

/** A wide bed with posts, a carved headboard with gold, and a quilt with a border. */
function drawGrandBed(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	beam(sketch, 8, 14, 80, 20);
	sketch.each((x, y) => {
		let top = 14 - Math.sqrt(Math.max(0, 1 - ((x - 47.5) / 34) ** 2)) * 10;
		if (x < 14 || x > 81 || y < top || y > 14) return null;
		return y < top + 2 ? "u" : "F";
	});
	sketch.fill(18, 18, 60, 2, "v").fill(18, 20, 60, 1, "w");
	sketch.fill(12, 28, 72, 58, "R").fill(12, 28, 72, 1, "g");
	for (let left of [18, 50]) {
		sketch
			.fill(left, 30, 28, 13, "V")
			.fill(left, 30, 27, 11, "g")
			.fill(left + 3, 36, 20, 1, "U");
	}
	sketch.each((x, y) => {
		if (x < 12 || x > 83 || y < 46 || y > 85) return null;
		if (y < 51) return y === 50 ? "V" : "U";
		let inset = Math.min(x - 12, 83 - x, y - 51, 85 - y);
		if (inset < 3) return inset === 2 ? "w" : "v";
		let away = Math.abs(((x - 48 + 160) % 16) - 8) + Math.abs(((y - 52) % 16) - 8);
		if (away < 2) return "u";
		if (away > 7 && away < 9) return "4";
		return x > 74 || y > 80 ? "4" : "3";
	});
	beam(sketch, 8, 84, 80, 8);
	for (let left of [6, 84]) {
		beam(sketch, left, 8, 6, 84);
		sketch.fill(left, 5, 6, 4, "v").fill(left, 5, 6, 1, "u");
	}
	return ground(outline(sketch), 48, 91, 46, 4);
}

/** The bed, made. */
export const GRAND_BED: Bitmap = drawn(drawGrandBed(), TOWN_PALETTE);
