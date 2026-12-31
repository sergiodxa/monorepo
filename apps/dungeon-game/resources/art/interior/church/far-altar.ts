/**
 * The altar at the far end of the church.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import { wax } from "./candle";

/**
 * The altar at the far end, four tiles wide and nearly three high: a stone table on two steps, under a white
 * cloth whose blue border hangs before it, with a row of candles and nobody carved over them.
 */
function drawFarAltar(): Sketch {
	let sketch = new Sketch(88, TILE * 4)
		.fill(0, 72, 128, 16, "0")
		.fill(1, 73, 126, 7, "k")
		.fill(1, 73, 126, 1, "R")
		.fill(1, 80, 126, 7, "l")
		.fill(1, 80, 126, 1, "R")
		.fill(8, 62, 112, 12, "0")
		.fill(9, 63, 110, 5, "U")
		.fill(9, 63, 110, 1, "R")
		.fill(9, 68, 110, 5, "l")
		.fill(18, 24, 92, 40, "0")
		.fill(19, 25, 90, 38, "l")
		.fill(19, 25, 3, 38, "k")
		.fill(106, 25, 3, 38, "n");
	sketch
		.fill(14, 18, 100, 16, "0")
		.fill(15, 19, 98, 14, "A")
		.fill(15, 19, 98, 1, "g")
		.fill(15, 32, 98, 1, "C");
	sketch.each((x, y) => {
		if (x < 28 || x > 99 || y < 33 || y > 60) return null;
		let hem = 57 + (Math.floor((x - 28) / 6) % 2 === 0 ? 2 : 0);
		if (y > hem) return null;
		if (x === 28 || x === 99 || y === hem) return "0";
		if (y > 47 && y < 55) {
			if (y === 48 || y === 54) return "u";
			let far = Math.abs(((x - 28) % 12) - 6) + Math.abs(y - 51);
			return far < 2.5 ? "g" : "β";
		}
		return (x - 28) % 12 < 2 ? "C" : "A";
	});
	for (let [x, height] of FAR_CANDLES) wax(sketch, x, 24, height);
	return sketch;
}

/** The candles on the altar at the far end, by the left side of each one and its height, in pixels. */
export const FAR_CANDLES: ReadonlyArray<readonly [x: number, height: number]> = [
	[22, 10],
	[34, 14],
	[46, 18],
	[79, 18],
	[91, 14],
	[103, 10],
];

/** The altar without the flames of its candles, which move apart. */
export const ALTAR: Bitmap = drawn(drawFarAltar(), TOWN_PALETTE);
