/**
 * The pillar of the den of Lindorm.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";

/** The pillar of the den: a standing stone with a serpent of runes that glows. */
function drawStone(): string[] {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let half = 11 - (y < 14 ? ((14 - y) ** 2 / 196) * 8 : 0);
			let across = x - 15.5 + (y < 30 ? 1 : 0);
			if (y < 3 || y > 61 || Math.abs(across) > half) return null;
			if (Math.abs(across) > half - 1 || y === 3 || y === 61) return "0";
			if (y < 12 + Math.sin(x) * 2 || y > 57) return "w";
			let snake = Math.abs(across - Math.sin(y * 0.24) * 5);
			if (y > 16 && y < 54) {
				if (snake < 1.2) return "g";
				if (snake < 2.4) return "d";
			}
			if (across < -7) return "a";
			return across < 5 ? "b" : "c";
		})
		.grid();
}

/** The pillar, a tile wide and two tall. */
export const LINDORM_PILLAR: Bitmap = drawn(drawStone(), {
	0: "#0c1230",
	a: "#8c9ccc",
	b: "#5c6ca4",
	c: "#3c4880",
	d: "#24305c",
	g: "#8ce4ff",
	w: "#e4eeff",
});
