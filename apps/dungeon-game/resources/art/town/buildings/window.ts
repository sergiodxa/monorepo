/**
 * The windows of the houses, which light up at dusk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** Panes of glass in a dark frame, with the sky on their upper corner. */
export function drawPanes(
	sketch: Sketch,
	x: number,
	y: number,
	width: number,
	height: number,
): Sketch {
	sketch
		.fill(x - 3, y - 3, width + 6, height + 6, "0")
		.fill(x - 2, y - 2, width + 4, height + 4, "F");
	sketch.fill(x - 2, y - 2, width + 4, 1, "E").fill(x - 1, y - 1, width + 2, height + 2, "0");
	for (let row = 0; row < height; row++) {
		for (let column = 0; column < width; column++) {
			let paint = band(
				column + row,
				[
					[5, "N"],
					[11, "O"],
				],
				"P",
			);
			sketch.fill(x + column, y + row, 1, 1, paint);
		}
	}
	sketch
		.fill(x + (width >> 1) - 1, y, 2, height, "F")
		.fill(x, y + (height >> 1) - 1, width, 2, "F");
	return sketch
		.fill(x - 3, y + height + 2, width + 6, 1, "E")
		.fill(x - 3, y + height + 3, width + 6, 1, "G");
}

/** A window of a house, with shutters or with a box of flowers. */
export function drawWindow(style: "plain" | "shutters" | "flowers"): string[] {
	let sketch = drawPanes(new Sketch(), 9, 6, 14, 14);
	if (style === "shutters") {
		for (let x of [1, 26]) {
			sketch.fill(x, 4, 5, 19, "0").fill(x + 1, 5, 3, 17, "θ");
			for (let y = 6; y < 21; y += 3) sketch.fill(x + 1, y, 3, 1, "η");
		}
	}
	if (style === "flowers") {
		sketch.fill(5, 22, 22, 7, "0").fill(6, 24, 20, 4, "F").fill(6, 24, 20, 1, "E");
		sketch.each((x, y) => {
			if (x < 6 || x > 25 || y < 19 || y > 23 || grain(x >> 1, y >> 1, 83) < 0.2) return null;
			return band(
				grain(x >> 1, y >> 1, 84),
				[
					[0.25, "Q"],
					[0.4, "u"],
					[0.7, "J"],
				],
				"K",
			);
		});
	}
	return sketch.tile();
}

/** The window by what is around it. */
export const WINDOWS: Family = familyOf(
	{ plain: drawWindow("plain"), shutters: drawWindow("shutters"), flowers: drawWindow("flowers") },
	TOWN_PALETTE,
);
