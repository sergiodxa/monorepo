/**
 * The hearth of the forge, from inside.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { carveForge } from "../../town/forge";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/**
 * The hearth of the forge, three tiles by four: a hood that comes out from the wall, the hollow with the
 * fire, and the slab that goes on into the room with its shadow.
 */
function drawHearth(): Sketch {
	let stone = (x: number, y: number, shade: number) => {
		let row = Math.floor(y / 10);
		let along = (x + (row % 2) * 9) % 18;
		let tones = ["U", "V", "W", "X", "Y", "T"];
		let tone = 2 + shade;
		if (y % 10 === 9 || along === 17) tone = 4;
		else if (y % 10 === 0 || along === 0) tone--;
		else if (grain(x >> 1, y >> 1, 213) < 0.1) tone++;
		return tones[Math.min(5, tone)]!;
	};
	let sketch = new Sketch(TILE * 4, TILE * 3).each((x, y) => {
		let across = Math.abs(x - 47.5);
		let isRight = x > 47;
		if (y < 30) {
			let half = 24 + (y / 30) * 16;
			let front = half - 7;
			if (across > half) return null;
			if (Math.abs(across - front) < 0.6) return isRight ? "Y" : "R";
			return across > front ? stone(x, y, isRight ? 2 : 1) : stone(x, y, 0);
		}
		if (y < 38 && across < 46)
			return band(
				y,
				[
					[32, "R"],
					[35, "U"],
					[37, "W"],
				],
				"Y",
			);
		if (y > 84 || across > 43) return null;
		return stone(x, y, y < 42 ? 2 : 0);
	});
	carveForge(sketch, { middle: 47.5, spring: 65, foot: 84, radius: 27, ring: 8, depth: 19 });
	sketch
		.fill(2, 85, 92, 9, "U")
		.fill(2, 85, 92, 1, "R")
		.fill(2, 94, 92, 6, "W")
		.fill(2, 94, 92, 1, "V");
	for (let x of [24, 48, 71]) sketch.fill(x, 86, 1, 14, "Y");
	sketch.each((x, y) => {
		let far = Math.hypot((x - 47.5) / 34, (y - 85) / 9);
		return y > 84 && y < 94 && far < 1 && grain(x >> 1, y, 233) < 1.1 - far ? "e" : null;
	});
	outline(sketch);
	return sketch.each((x, y) =>
		y > 100 && y < 107 && x > 3 + (y - 101) && x < 95 - (y >> 6) ? "_" : null,
	);
}

/** The hearth with its fire lit. */
export const HEARTH: Bitmap = drawn(drawHearth(), TOWN_PALETTE);
