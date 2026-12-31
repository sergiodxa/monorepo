/**
 * The barrel that stands by the shops and in the rooms with a counter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A barrel, one tile wide and two high. */
export function drawBarrel(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		let top = Math.hypot((x - 15.5) / 11, (y - 33) / 4.5);
		if (top < 0.75) return x % 5 === 0 ? "G" : "F";
		if (top < 1) return "E";
		let half = 11 + Math.sin(((y - 33) / 27) * Math.PI) * 2;
		let bottom = 57 + Math.sqrt(Math.max(0, 1 - ((x - 15.5) / half) ** 2)) * 4;
		if (y < 33 || y > bottom || Math.abs(x - 15.5) > half) return null;
		let bend = Math.round(Math.sqrt(Math.max(0, 1 - ((x - 15.5) / half) ** 2)) * 4);
		let hoop = y - bend;
		if ((hoop >= 37 && hoop < 40) || (hoop >= 51 && hoop < 54)) return x < 13 ? "6" : "7";
		if ((x + 1) % 5 === 0) return "G";
		return band(
			x,
			[
				[9, "E"],
				[21, "F"],
			],
			"G",
		);
	});
	return ground(outline(sketch), 16, 59, 15, 4);
}

/** The barrel, closed. */
export const BARREL: Bitmap = drawn(drawBarrel(), TOWN_PALETTE);
