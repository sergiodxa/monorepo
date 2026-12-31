/**
 * The drying line behind the houses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** What hangs from the drying line: where it starts, how wide and long it is, and its colors. */
const LAUNDRY = [
	{ x: 14, width: 20, length: 27, light: "g", paint: "A", shade: "C" },
	{ x: 39, width: 14, length: 18, light: "1", paint: "2", shade: "4" },
	{ x: 58, width: 20, length: 24, light: "O", paint: "P", shade: "t" },
] as const;

/** A drying line between two posts with clothes on it, three tiles wide and two high. */
function drawClothesline(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 3);
	let sag = (x: number) => 14 + Math.round(4 * Math.sin(((x - 8) / 80) * Math.PI));
	for (let x of [6, 86]) {
		sketch
			.fill(x, 8, 5, 52, "F")
			.fill(x, 8, 2, 52, "E")
			.fill(x + 4, 8, 1, 52, "G");
		sketch.fill(x - 3, 11, 11, 3, "F").fill(x - 3, 11, 11, 1, "E");
	}
	sketch.each((x, y) => (x > 10 && x < 86 && y === sag(x) ? "B" : null));
	for (let { length, light, paint, shade, width, x } of LAUNDRY) {
		sketch.each((column, row) => {
			let across = column - x;
			let down = row - sag(column);
			if (across < 0 || across >= width || down < 0 || down >= length) return null;
			if (down === length - 1 || across === width - 1) return shade;
			if (across % 6 === 5 && down > 5) return shade;
			return across % 6 === 0 || down === 0 ? light : paint;
		});
		for (let peg of [x + 1, x + width - 3]) sketch.fill(peg, sag(peg) - 2, 2, 4, "v");
	}
	outline(sketch);
	return ground(ground(sketch, 8, 59, 9, 3), 88, 59, 9, 3);
}

/** The line with the clothes out, from one post to the other. */
export const CLOTHESLINE: Bitmap = drawn(drawClothesline(), TOWN_PALETTE);
