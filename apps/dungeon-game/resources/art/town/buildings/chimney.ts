/**
 * The chimney smoke comes out of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A brick chimney, one tile wide and two high. */
function drawChimney(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		if (x < 7 || x > 24 || y < 10 || y > 54) return null;
		if (x === 7 || x === 24 || y === 54) return "0";
		let row = Math.floor(y / 5);
		if (y % 5 === 4 || (x + (row % 2) * 4) % 8 === 7) return "5";
		return x > 19
			? "4"
			: band(grain(Math.floor((x + (row % 2) * 4) / 8), row, 86), [[0.35, "2"]], "3");
	});
	sketch
		.fill(5, 6, 22, 8, "0")
		.fill(6, 7, 20, 6, "W")
		.fill(6, 7, 20, 2, "U")
		.fill(6, 12, 20, 1, "X");
	return sketch.fill(10, 8, 12, 2, "9");
}

/** The chimney, which stands on any roof. */
export const CHIMNEY: Bitmap = drawn(drawChimney(), TOWN_PALETTE);
