/**
 * The holes in the roof of the inn, and the planks that cover them while it is mended.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { nail } from "./wood";

/** A hole in the roof, with the beams showing in it. The same shape is what fresh planks cover later. */
function isHole(x: number, y: number): boolean {
	let ragged = grain(x >> 2, y >> 2, 303) * 6;
	return ((x - 31.5) / 24) ** 2 + ((y - 16) / 11) ** 2 < 1 - ragged / 14;
}

/** A hole in a roof, two tiles wide. */
export function drawHole(): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		if (!isHole(x, y)) return isHole(x, y - 2) || isHole(x - 2, y) || isHole(x + 2, y) ? "5" : null;
		if (!isHole(x, y - 2)) return "0";
		if (x % 13 < 3) return x % 13 === 0 ? "F" : "H";
		return "9";
	});
}

/** The planks that cover a hole of a roof while it is mended, two tiles wide. */
export function drawPatch(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let [line, { from, to }] of [
		{ from: 8, to: 54 },
		{ from: 5, to: 57 },
		{ from: 9, to: 55 },
		{ from: 6, to: 52 },
	].entries()) {
		nail(sketch, { x: from, y: 4 + line * 6 }, to - from, line % 2, "fresh");
	}
	return sketch;
}

/** A hole with the beams showing in it. */
export const ROOF_HOLE: Bitmap = drawn(drawHole(), TOWN_PALETTE);

/** The planks over the same hole. */
export const ROOF_PATCH: Bitmap = drawn(drawPatch(), TOWN_PALETTE);
