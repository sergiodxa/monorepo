/**
 * The terrace before the entrance: its slabs, its steps and its kerb.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { flip } from "../../sprite";
import { drawn, familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The large old slabs of the terrace: worn, cracked, each a little different from the next. */
function slabAt(x: number, y: number): string {
	let row = Math.floor(y / 21.4);
	let moved = (x + [0, 17, 40][row]!) % 96;
	let widths = [
		[36, 28, 32],
		[30, 38, 28],
		[34, 26, 36],
	][row]!;
	let slab = 0;
	while (moved >= widths[slab]!) moved -= widths[slab++]!;
	let line = y - Math.ceil(row * 21.4);
	let last = widths[slab]! - 1;
	if (line === 0 || moved === 0) return "Y";
	if ((moved === 1 || moved === last) && line === 1) return "Y";
	let crack = Math.round(moved * 0.7 + Math.sin(moved / 3) * 2.5) - 4;
	if ((slab + row) % 3 === 0 && line === crack && moved < last - 6) return "X";
	if (line === 1 || moved === 1) return "U";
	if (grain(x, y, 131) > 0.965) return "X";
	return grain(slab, row, 132) > 0.55 ? "V" : "W";
}

/** The two steps down from the terrace to the square. */
export function drawSteps(side: "m" | "w" | "e"): string[] {
	return new Sketch()
		.each((x, y) => {
			let across = side === "e" ? TILE - 1 - x : x;
			if (side !== "m" && across < (y < 15 ? 0 : 1)) return "0";
			if (side !== "m" && across < 7) return band(y % 16, [[2, "U"]], across > 5 ? "Y" : "V");
			let line = y % 15;
			if (y === 30) return "0";
			if (y > 30) return "i";
			if (line === 9 || line === 14) return "Y";
			if (line > 9) return (x + (y > 15 ? 12 : 0)) % 32 === 5 ? "Y" : "X";
			if (line === 0) return "U";
			return grain(x >> 1, y, 133) > 0.94 ? "W" : "V";
		})
		.tile();
}

/** The low kerb at a side of the terrace. */
export function drawKerb(): string[] {
	return new Sketch()
		.each((x, y) => {
			if (x > 8) return null;
			if (x === 0 || x === 8) return "0";
			if (y % 16 === 15) return "Y";
			if (x < 3) return "U";
			return x > 5 ? "X" : "V";
		})
		.tile();
}

/** The slabs in the pattern they repeat in. */
export const SLABS: Bitmap = drawn(new Sketch(TILE * 2, TILE * 3).each(slabAt), TOWN_PALETTE);

/** The steps down to the square, by their side. */
export const STEPS: Family = familyOf(
	{ w: drawSteps("w"), m: drawSteps("m"), e: drawSteps("e") },
	TOWN_PALETTE,
);

/** The kerb on each side. */
export const KERBS: Family = familyOf({ w: drawKerb(), e: flip(drawKerb()) }, TOWN_PALETTE);
