/**
 * The carpet that leads to a counter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** A long carpet that leads to a counter, two tiles wide. */
export function drawRunner(part: "n" | "m" | "s"): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		let side = Math.min(x, 63 - x);
		let end = { n: y, m: TILE, s: TILE - 1 - y }[part];
		if (part === "s" && y > 28) return side > 1 && x % 3 !== 0 ? "B" : null;
		let inset = Math.min(side, part === "s" ? end - 3 : end);
		if (inset === 0) return "0";
		if (inset < 3) return "δ";
		if (inset < 5) return "v";
		let far = Math.abs(x - 31.5) + Math.abs((y % 32) - 15.5);
		if (far < 5) return "u";
		if (far < 8) return "ε";
		return grain(x, y, 224) < 0.08 ? "β" : "γ";
	});
}

/** The carpet by its part: the end at the counter, the middle that repeats, and the end at the door. */
export const RUNNERS: Family = familyOf(
	{ n: drawRunner("n"), m: drawRunner("m"), s: drawRunner("s") },
	TOWN_PALETTE,
);
