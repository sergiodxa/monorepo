/**
 * The pillar of the den of Fafnir.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";

/** The colors of the treasure. */
export const GOLD = {
	shine: "#fff4b0",
	light: "#f8cc50",
	body: "#d09028",
	shadow: "#8c5420",
	edge: "#2c1620",
} as const;

/** The pillar of the den: a column of the hall with gold at both ends and coins at its foot. */
function drawColumn(): string[] {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let across = Math.abs(x - 15.5);
			let half = 8;
			if (y < 12) half = 13 - Math.floor(y / 5);
			else if (y > 50) half = 10 + Math.floor((y - 50) / 3);
			if (y < 1 || y > 61 || across > half) return null;
			if (across > half - 1 || y === 1 || y === 61 || y === 12) return "0";
			if (y > 50) {
				let coin = (x + Math.floor(y / 3) * 3) % 6;
				if (coin === 0 || y % 3 === 0) return "s";
				return coin < 3 ? "h" : "g";
			}
			if (y < 12) return x < 13 ? "h" : "g";
			if ((x - 8) % 5 === 0) return "c";
			return x < 13 ? "a" : "b";
		})
		.grid();
}

/** The pillar, a tile wide and two tall. */
export const FAFNIR_PILLAR: Bitmap = drawn(drawColumn(), {
	0: GOLD.edge,
	a: "#a490b8",
	b: "#74608c",
	c: "#4c3c64",
	h: GOLD.shine,
	g: GOLD.light,
	s: GOLD.shadow,
});
