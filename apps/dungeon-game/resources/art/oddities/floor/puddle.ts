/**
 * The puddle that shows another sky.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";

import { FLOOR_COLORS } from "./colors";

/** Where the sky of the puddle has a star. */
const STARS = [
	[14, 15],
	[21, 21],
	[28, 12],
	[33, 23],
	[50, 20],
	[45, 25],
] as const;

/** A puddle with the night of outside in it: the moon, some stars and one ring where a drop fell. */
export function drawPuddle(): Bitmap {
	return drawn(
		new Sketch(TILE, TILE * 2).each((x, y) => {
			let wave = Math.sin(x / 5) * 0.06 + Math.sin(x / 2.7 + 1) * 0.03;
			let far = Math.hypot((x - 31.5) / 28, (y - 17) / 12) + wave;
			if (far > 1) return null;
			if (far > 0.93) return y < 14 ? "0" : "l";
			if (Math.hypot(x - 40, y - 15) < 5.2) {
				return Math.hypot(x - 37.6, y - 13.4) < 4.6 ? "n" : "i";
			}
			if (STARS.some(([column, row]) => column === x && row === y)) return "i";
			if (STARS.some(([column, row]) => Math.abs(column - x) + Math.abs(row - y) === 1)) return "l";
			let ring = Math.hypot((x - 20) / 1.8, y - 17);
			if (Math.abs(ring - 4) < 0.4 && grain(x, y, 421) < 0.7) return "l";
			return y > 19 ? "N" : "n";
		}),
		FLOOR_COLORS,
	);
}
