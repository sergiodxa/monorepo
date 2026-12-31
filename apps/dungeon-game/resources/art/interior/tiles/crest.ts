/**
 * The crest of the Guild.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/** The crest over the Guild's counter: a shield before two crossed swords, two tiles by two. */
export function drawCrest(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	for (let side of [1, -1]) {
		sketch.each((x, y) => {
			let across = (x - 31.5) * side;
			let away = across - (32 - y);
			if (y < 5 || y > 58 || Math.abs(away) > 2.6) return null;
			if (y > 50) return "w";
			return away < 0 ? "g" : "V";
		});
		sketch.each((x, y) => {
			let across = (x - 31.5) * side;
			let along = across + (32 - y);
			return Math.abs(across - (32 - y) + 0) < 8 && Math.abs(along + 34) < 3 ? "v" : null;
		});
	}
	sketch.each((x, y) => {
		let across = Math.abs(x - 31.5);
		let half = y < 34 ? 17 : 17 - ((y - 34) / 18) ** 2 * 17;
		if (y < 12 || y > 52 || across > half) return null;
		if (across > half - 3 || y < 15) return "v";
		let isQuarter = x < 32 === y < 32;
		return isQuarter ? "γ" : "B";
	});
	sketch.fill(28, 28, 8, 8, "u").fill(30, 30, 4, 4, "v");
	return outline(sketch);
}

/** The crest, for the wall over the counter. */
export const CREST: Bitmap = drawn(drawCrest(), TOWN_PALETTE);
