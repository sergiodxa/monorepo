/**
 * The steps the statues stand on, at home and in the church.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** The step the statue of a home stands on, two tiles wide, with a candle at each side of it. */
function drawDais(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2)
		.fill(0, 6, 64, 25, "0")
		.fill(1, 7, 62, 16, "k")
		.fill(1, 7, 62, 1, "R")
		.fill(1, 23, 62, 7, "l")
		.fill(1, 23, 62, 1, "R");
	sketch.each((x, y) =>
		y > 8 && y < 22 && x > 0 && x < 63 && grain(x >> 1, y, 314) < 0.05 ? "l" : null,
	);
	return sketch;
}

/**
 * The step of the church, four tiles wide: its top as deep as the ground it takes, its front, and on it the
 * pedestal that lifts the statue over the altar, with a gilded band.
 */
function drawGreatDais(): Sketch {
	return new Sketch(TILE * 3, TILE * 4)
		.fill(2, 6, 124, 69, "0")
		.fill(3, 7, 122, 57, "k")
		.fill(3, 7, 122, 1, "R")
		.fill(3, 7, 1, 57, "R")
		.fill(7, 11, 114, 49, "l")
		.fill(8, 12, 112, 47, "U")
		.fill(8, 12, 112, 1, "m")
		.each((x, y) => {
			if (x < 8 || x > 119 || y < 13 || y > 58) return null;
			if ((x + (y > 35 ? 14 : 0)) % 28 === 7 || y === 35) return "l";
			return grain(x >> 1, y >> 1, 314) < 0.05 ? "k" : null;
		})
		.fill(3, 64, 122, 10, "l")
		.fill(3, 64, 122, 1, "R")
		.fill(3, 72, 122, 2, "m")
		.each((x, y) => (y > 64 && y < 74 && x % 31 === 0 && x > 3 && x < 125 ? "n" : null))
		.fill(36, 12, 56, 11, "0")
		.fill(37, 13, 54, 9, "U")
		.fill(37, 13, 54, 1, "R")
		.fill(37, 20, 54, 2, "l")
		.fill(41, 22, 46, 28, "0")
		.fill(42, 23, 44, 26, "k")
		.fill(42, 23, 3, 26, "R")
		.fill(81, 23, 5, 26, "m")
		.fill(42, 25, 44, 1, "u")
		.fill(42, 26, 44, 2, "v")
		.fill(42, 28, 44, 1, "w")
		.fill(33, 49, 62, 10, "0")
		.fill(34, 50, 60, 8, "U")
		.fill(34, 50, 60, 1, "R")
		.fill(34, 56, 60, 2, "l");
}

/** The step of a home, with its two candles. */
export const DAIS: Bitmap = drawn(drawDais(), TOWN_PALETTE);

/** The step of the church. */
export const GREAT_DAIS: Bitmap = drawn(drawGreatDais(), TOWN_PALETTE);
