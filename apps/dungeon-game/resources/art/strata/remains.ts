/**
 * The grave of an earlier character: a stone and its mound of earth, which is a hole once someone took
 * what was left there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { Family } from "../tileset";

import { grain, Sketch, TILE } from "../sketch";
import { familyOf } from "../tileset";

/** Stone and earth. */
const COLORS: Palette = {
	0: "#14101c",
	a: "#a8aec4",
	b: "#868ca6",
	c: "#626884",
	d: "#444a62",
	e: "#6a4a38",
	E: "#4a3228",
	h: "#8c6648",
};

/** A headstone with its mound, one tile wide and two high. Opened, the mound is a hole. */
function drawGrave(isOpen: boolean): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let across = Math.abs(x - 15.5);
		let top = 12 + Math.max(0, across - 5) ** 2 * 0.22;
		if (across < 11 && y >= top && y < 44) {
			if (across > 9.6 || y < top + 1.4) return "0";
			let isCross = (across < 1.6 && y > 18 && y < 34) || (across < 5.6 && y > 22 && y < 25);
			if (isCross) return "d";
			if (x < 8 || y < top + 3) return "a";
			if (x > 23) return "c";
			return grain(x >> 1, y >> 1, 301) < 0.14 ? "c" : "b";
		}
		let mound = Math.hypot(across / 15, (y - 52) / 9);
		if (mound > 1) return null;
		if (mound > 0.9) return "0";
		if (isOpen && mound < 0.68) return mound > 0.56 ? "E" : "0";
		if (y > 56 || grain(x >> 1, y >> 1, 302) < 0.3) return "E";
		return grain(x, y >> 1, 303) < 0.12 ? "h" : "e";
	});
}

/** Draws a grave before and after someone took what was left in it. */
export function drawRemains(): Family {
	let tiles: Record<string, Grid> = {};
	for (let [name, isOpen] of [
		["grave", false],
		["grave-open", true],
	] as const) {
		let sketch = drawGrave(isOpen);
		tiles[`${name}-upper`] = sketch.tile(0);
		tiles[`${name}-lower`] = sketch.tile(1);
	}
	return familyOf(tiles, COLORS);
}
