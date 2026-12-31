/**
 * The note somebody left on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { Sketch, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { outline } from "../../town/shapes";

import { COLORS } from "./colors";

/** A sheet with writing on the floor, held by a stone, with a drop of blood on a corner. */
function drawNote(): Grid {
	let sketch = new Sketch();
	sketch.each((x, y) => {
		let [across, down] = [x - 16 + (y - 16) * 0.24, y - 16 - (x - 16) * 0.2];
		if (Math.abs(across) > 8.6 || Math.abs(down) > 10.4) return null;
		if (across > 5 && down < -7 && across - down > 13.6) return null;
		if (Math.abs(across) > 7.6 || Math.abs(down) > 9.4) return across > 7 || down > 9 ? "q" : "P";
		if (across > 3 && down > 5) return Math.hypot(across - 5, down - 7) < 2.4 ? "r" : "p";
		let line = Math.round(down + 8);
		let isLine = line % 3 === 0 && line > 0 && line < 15 && Math.abs(across) < 6;
		return isLine && grain(x >> 1, line, 221) < 0.8 ? "i" : "p";
	});
	outline(sketch);
	sketch.each((x, y) => {
		let far = Math.hypot((x - 9) / 4.4, (y - 7) / 3.6);
		if (far > 1.25) return null;
		if (far > 1) return "0";
		return x + y < 14 ? "n" : "N";
	});
	return sketch.each((x, y) => (y > 26 && y < 29 && x > 9 && x < 24 ? "_" : null)).tile();
}

/** The note, on a tile of floor. */
export const NOTE: Bitmap = drawn(drawNote(), COLORS);
