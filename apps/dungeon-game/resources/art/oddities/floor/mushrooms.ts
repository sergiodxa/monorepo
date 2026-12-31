/**
 * The mushrooms with a cup of tea among them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { outline } from "../../town/shapes";

import { FLOOR_COLORS } from "./colors";

/** A brown mushroom of a size, by the middle of its foot. */
function mushroom(sketch: Sketch, x: number, y: number, size: number): void {
	sketch.fill(x - 2, y - size, 4, size, "k").fill(x + 1, y - size, 1, size, "K");
	sketch.each((column, line) => {
		let far = Math.hypot((column - x + 0.5) / (size * 0.95), (line - y + size) / (size * 0.8));
		if (far > 1 || line > y - size + 1) return null;
		if (grain(column >> 1, line >> 1, 431 + size) < 0.12) return "k";
		return line > y - size - 1 || column > x + size * 0.4 ? "O" : "o";
	});
}

/** Mushrooms in a row, and in the place of one of them a cup of tea on its saucer. */
export function drawMushrooms(): Bitmap {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let [x, y, size] of [
		[8, 26, 6],
		[20, 28, 8],
		[47, 28, 7],
		[58, 25, 5],
	] as const) {
		mushroom(sketch, x, y, size);
	}
	sketch.stamp(
		[
			"..mmmmmmm...",
			".mOOOOOOOm..",
			".mmmmmmmmMmm",
			".mbmbmbmbM.m",
			".mmmmmmmmMmm",
			"..mmmmmmM...",
			"MmmmmmmmmmM.",
			".MMMMMMMMM..",
		],
		28,
		20,
	);
	outline(sketch);
	let steam = [
		[32, 16],
		[31, 14],
		[32, 12],
		[36, 15],
		[37, 13],
		[36, 11],
	] as const;
	for (let [x, y] of steam) sketch.fill(x, y, 1, 2, "M");
	let rows = sketch.grid();
	return drawn(
		sketch.each((x, y) => (rows[y]![x] === "." && y > 26 && y < 30 && x > 3 ? "_" : null)),
		FLOOR_COLORS,
	);
}
