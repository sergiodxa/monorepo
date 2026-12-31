/**
 * The map of a study.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** A map of the coast in a frame, for a wall. */
export function drawMap(): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => {
		if (y < 6 || y > 47) return null;
		let inset = Math.min(x, 63 - x, y - 6, 47 - y);
		if (inset === 0) return "0";
		if (inset < 4) return x < 4 || y < 10 ? "E" : "G";
		if (inset === 4) return "0";
		let coast = 30 + Math.sin(x * 0.21) * 6 + Math.sin(x * 0.53 + 1) * 3;
		let island = Math.hypot((x - 46) / 7, (y - 17) / 4.5);
		if (Math.abs(island - 1) < 0.16 || Math.abs(y - coast) < 0.8) return "h";
		if (island < 1 || y > coast) return grain(x >> 1, y >> 1, 251) < 0.12 ? "f" : "C";
		let isRoute = Math.abs(y - (26 - x * 0.18)) < 0.7 && x > 14 && x < 40 && x % 5 < 3;
		if (isRoute) return "3";
		return y % 6 === 0 && (x + y) % 9 < 3 ? "C" : "B";
	});
}

/** The map in its frame. */
export const COAST_MAP: Bitmap = drawn(drawMap(), TOWN_PALETTE);
