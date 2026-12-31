/**
 * The small window that comes out of a roof, in the color of each one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { inEveryColor } from "./shingles";
import { surfaceAt } from "./surfaces";
import { drawPanes } from "./window";

/** A small window that comes out of a roof, two tiles by two. */
function drawDormer(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch.each((x, y) => {
		let far = Math.abs(x - 31.5);
		let above = y - (12 + far);
		if (far < 17 && above >= 9 && y < 54) return far > 16 ? "0" : surfaceAt("timber", x, y);
		if (far > 23 || above < 0) return null;
		if (above < 1 || (above >= 8 && above < 9)) return "0";
		if (above < 8)
			return band(
				above,
				[
					[3, x < 32 ? "1" : "2"],
					[6, x < 32 ? "2" : "3"],
				],
				x < 32 ? "3" : "4",
			);
		return null;
	});
	sketch.fill(15, 53, 34, 1, "0").fill(16, 54, 34, 3, "_");
	drawPanes(sketch, 25, 32, 14, 15);
	return sketch;
}

/** The window by the color of its roof. */
export const DORMERS: Family = familyOf(inEveryColor(drawDormer()), TOWN_PALETTE);
