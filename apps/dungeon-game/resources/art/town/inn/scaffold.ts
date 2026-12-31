/**
 * The scaffold in front of the inn while it is mended.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A scaffold three tiles wide and four high: posts, two floors of planks and a ladder. */
function drawScaffold(): Sketch {
	let [width, height] = [TILE * 3, TILE * 4];
	let sketch = new Sketch(height, width);
	let post = (x: number) =>
		sketch
			.fill(x - 1, 2, 6, height - 3, "0")
			.fill(x, 3, 4, height - 5, "f")
			.fill(x, 3, 1, height - 5, "e")
			.fill(x + 3, 3, 1, height - 5, "h");
	for (let [from, to] of [
		[12, 40],
		[62, 88],
	] as const) {
		for (let x = from; x < to; x++) {
			let y = Math.round(54 + ((x - from) / (to - from)) * 36);
			sketch
				.fill(x, y - 1, 1, 5, "0")
				.fill(x, y, 1, 3, "h")
				.fill(x, y, 1, 1, "f");
		}
	}
	for (let x of [6, 86]) post(x);
	for (let y of [44, 92]) {
		sketch
			.fill(1, y, 94, 8, "0")
			.fill(2, y + 1, 92, 6, "f")
			.fill(2, y + 1, 92, 1, "e");
		sketch.fill(2, y + 6, 92, 1, "h");
		for (let x of [31, 63]) sketch.fill(x, y + 1, 1, 6, "i");
	}
	for (let x of [44, 60]) {
		sketch
			.fill(x - 1, 34, 5, height - 35, "0")
			.fill(x, 35, 3, height - 37, "E")
			.fill(x, 35, 1, height - 37, "f");
	}
	for (let y = 40; y < height - 6; y += 9) {
		sketch
			.fill(47, y - 1, 13, 5, "0")
			.fill(47, y, 13, 3, "E")
			.fill(47, y, 13, 1, "f");
	}
	sketch.fill(22, 33, 12, 11, "0").fill(23, 35, 10, 8, "7").fill(23, 35, 3, 8, "6");
	sketch.fill(23, 34, 10, 2, "A").fill(26, 27, 2, 8, "F");
	return sketch;
}

/** The scaffold with its ladder. */
export const SCAFFOLD: Bitmap = drawn(drawScaffold(), TOWN_PALETTE);
