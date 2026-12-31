/**
 * The pointed roof over a tower, in every color of roof.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { shingleAt } from "./shingles";
import { inEveryColor } from "./shingles";

/** A pointed roof over a tower two tiles wide, three high. */
function drawSpire(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	return sketch.each((x, y) => {
		let half = ((y - 6) / 84) * 32;
		let across = x - 31.5;
		if (y < 6) return Math.abs(across) < 2 ? "v" : null;
		if (y > 90)
			return Math.abs(across) < 31
				? band(
						y,
						[
							[92, "F"],
							[94, "H"],
						],
						"0",
					)
				: null;
		if (Math.abs(across) > half) return null;
		if (Math.abs(across) > half - 1.3) return "0";
		let share = (across + half) / (half * 2);
		if (Math.abs(share - 0.55) < 0.03) return "1";
		let key = shingleAt(x, y);
		if (share < 0.55) return key;
		return String(Math.min(5, Number(key) + 1));
	});
}

/** The roof by its color. */
export const SPIRES: Family = familyOf(inEveryColor(drawSpire()), TOWN_PALETTE);
