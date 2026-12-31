/**
 * The carpet of the aisle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** The carpet of the aisle, two tiles wide, from the step of the altar to the door. */
function drawAisle(part: "n" | "m" | "s"): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		let side = Math.min(x, 63 - x);
		let end = { n: y, m: TILE, s: TILE - 1 - y }[part];
		let inset = Math.min(side - 2, end);
		if (inset < 0) return null;
		if (inset === 0) return "0";
		if (inset < 3) return "u";
		if (inset < 4) return "w";
		if (inset < 9) return (x + y) % 6 < 2 ? "γ" : "δ";
		if (inset < 10) return "v";
		let far = Math.abs(x - 31.5) * 0.8 + Math.abs((y % 32) - 15.5);
		if (far < 3) return "R";
		if (far < 6) return "β";
		return far < 7.5 ? "ε" : band(grain(x, y, 316), [[0.07, "δ"]], "γ");
	});
}

/** The carpet by its part: the end at the altar, the middle that repeats, and the end at the door. */
export const AISLES: Family = familyOf(
	{ n: drawAisle("n"), m: drawAisle("m"), s: drawAisle("s") },
	TOWN_PALETTE,
);
