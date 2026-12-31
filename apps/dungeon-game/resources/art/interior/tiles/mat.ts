/**
 * The mats before the counters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** A woven mat before a counter, three tiles by one. */
export function drawMat(paint: string, light: string): Sketch {
	return new Sketch(TILE, TILE * 3).each((x, y) => {
		let inset = Math.min(x - 2, 93 - x, y - 3, 28 - y);
		if (inset < 0) return null;
		if (inset === 0) return "0";
		if (inset < 3) return "C";
		return (x + (y >> 2) * 2) % 8 < 2 ? light : paint;
	});
}

/** The mat in each of its colors. */
export const MATS: Family = familyOf(
	{ red: drawMat("3", "2"), green: drawMat("θ", "η") },
	TOWN_PALETTE,
);
