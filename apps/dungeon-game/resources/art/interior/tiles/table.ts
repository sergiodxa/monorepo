/**
 * The table of the Guild's hall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import { woodAt } from "./wood";

/** A round stool seen from above, by the middle of its seat. */
function drawStool(sketch: Sketch, middle: number, seat: number): void {
	sketch.fill(middle - 5, seat, 3, 9, "0").fill(middle + 3, seat, 3, 9, "0");
	sketch.fill(middle - 4, seat, 1, 8, "F").fill(middle + 4, seat, 1, 8, "G");
	sketch.each((x, y) => {
		let far = Math.hypot((x - middle) / 8, (y - seat) / 5.5);
		let under = Math.hypot((x - middle) / 8, (y - seat - 2) / 5.5);
		if (far > 1) return under <= 1 ? "0" : null;
		if (far > 0.84) return "0";
		if (y - seat < -2) return "e";
		return grain(x >> 2, y, 234) < 0.2 ? "F" : "E";
	});
}

/** A low round table with stools around it, mugs, bread and a candle, two tiles by three. */
export function drawTable(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	sketch.each((x, y) => (Math.hypot((x - 32) / 29, (y - 66) / 22) < 1 ? "_" : null));
	for (let x of [15, 49]) drawStool(sketch, x, 36);
	sketch.fill(27, 60, 11, 20, "0").fill(28, 60, 9, 19, "G").fill(28, 60, 3, 19, "F");
	sketch.each((x, y) => {
		let far = Math.hypot((x - 32) / 25, (y - 52) / 17);
		let edge = Math.hypot((x - 32) / 25, (y - 57) / 17);
		if (far > 1) return edge <= 1 ? (edge > 0.95 && "0") || "G" : null;
		if (far > 0.95) return "0";
		if (far > 0.86) return y < 52 ? "e" : "F";
		return (y + 1) % 8 === 0
			? "F"
			: woodAt(x, y >> 1, 212)
					.replace("F", "E")
					.replace("G", "F");
	});
	for (let [x, y] of [
		[14, 44],
		[43, 50],
	] as const) {
		sketch
			.fill(x, y, 8, 10, "0")
			.fill(x + 1, y + 1, 6, 8, "F")
			.fill(x + 1, y + 1, 2, 8, "E");
		sketch
			.fill(x + 1, y + 1, 6, 3, "g")
			.fill(x + 1, y + 6, 6, 1, "6")
			.fill(x + 8, y + 3, 2, 5, "0");
	}
	sketch.each((x, y) => {
		let far = Math.hypot((x - 30) / 8, (y - 59) / 5);
		if (far > 1) return null;
		if (far > 0.82) return "0";
		if (Math.hypot((x - 30) / 5, (y - 58) / 2.8) < 1) return y < 58 ? "f" : "w";
		return "U";
	});
	sketch.fill(30, 37, 5, 11, "0").fill(31, 38, 3, 9, "A").fill(33, 38, 1, 9, "C");
	sketch
		.fill(31, 33, 3, 5, "x")
		.fill(32, 32, 1, 5, "u")
		.fill(28, 47, 9, 3, "0")
		.fill(29, 47, 7, 2, "v");
	for (let x of [13, 51]) drawStool(sketch, x, 77);
	return sketch;
}

/** The table, with a stool on each side. */
export const TABLE: Bitmap = drawn(drawTable(), TOWN_PALETTE);
