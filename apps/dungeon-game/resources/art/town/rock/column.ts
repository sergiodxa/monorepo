/**
 * The columns of the old terrace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A column of the old terrace, one tile wide and three high; broken, only its lower part stands. */
export function drawColumn(isBroken: boolean): Sketch {
	let sketch = new Sketch(TILE * 3, TILE);
	let top = isBroken ? 50 : 14;
	sketch.each((x, y) => {
		let across = x - 15.5;
		if (Math.abs(across) > 9 || y < top || y > 84) return null;
		if (isBroken && y < top + 6 + Math.sin(x / 2.2) * 5) return null;
		if (Math.abs((y - 40) % 24) < 1) return "Y";
		if ((x - 7) % 4 === 3) return across < 2 ? "X" : "Y";
		if (grain(x >> 1, y >> 2, 141) > 0.93) return "X";
		return band(
			across,
			[
				[-4, "U"],
				[3, "V"],
				[6, "W"],
			],
			"X",
		);
	});
	let block = (x: number, y: number, width: number, height: number) =>
		sketch
			.fill(x, y, width, height, "0")
			.fill(x + 1, y + 1, width - 2, height - 2, "V")
			.fill(x + 1, y + 1, width - 2, 2, "U")
			.fill(x + 1, y + height - 3, width - 2, 2, "X");
	block(3, 82, 26, 10);
	if (!isBroken) {
		block(4, 7, 24, 9);
		sketch.each((x, y) => (y < 10 && x > 20 && y < 7 + (x - 20) * 0.7 ? "." : null));
	}
	sketch.each((x, y) => {
		let isVine = Math.abs(x - 10 - Math.sin(y / 6) * 4) < 2 && y > 58 && y < 84;
		return isVine && grain(x, y, 142) > 0.3 ? "K" : null;
	});
	return ground(outline(sketch), 16, 91, 16, 4);
}

/** The column, whole and then broken. */
export const COLUMNS: Family = familyOf(
	{ "0": drawColumn(false), "1": drawColumn(true) },
	TOWN_PALETTE,
);
