/**
 * The tables of a feast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A long table with a cloth, jugs and cups on it. Three tiles wide and two high. */
export function drawTable(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 3);
	for (let x of [8, 82]) sketch.fill(x, 44, 6, 18, "F").fill(x, 44, 2, 18, "E");
	sketch.fill(2, 20, 92, 20, "A").fill(2, 20, 92, 2, "R");
	sketch.each((x, y) => {
		if (x < 2 || x > 93 || y < 40) return null;
		let hem = 50 + Math.abs(((x - 2) % 12) - 6) * 0.7;
		if (y > hem) return null;
		if (y > hem - 2) return "3";
		return (x - 2) % 12 < 2 ? "D" : "C";
	});
	sketch.fill(2, 39, 92, 2, "2");
	for (let x of [5, 35, 65]) {
		sketch
			.fill(x, 33, 5, 6, "0")
			.fill(x + 1, 33, 3, 5, "E")
			.fill(x + 1, 33, 3, 1, "v");
	}
	for (let x of [27, 59]) {
		sketch
			.fill(x, 22, 9, 12, "0")
			.fill(x + 1, 23, 7, 10, "6")
			.fill(x + 1, 23, 2, 10, "I");
		sketch.fill(x + 1, 23, 7, 2, "v").fill(x + 9, 25, 2, 6, "0");
	}
	return ground(outline(sketch), 48, 60, 46, 4);
}

/** The table before anybody brings a dish. */
export const FEAST_TABLE: Bitmap = drawn(drawTable(), TOWN_PALETTE);
