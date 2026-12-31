/**
 * The pillar of the den of Nidhogg.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";

/** The pillar of the den: a root that goes up, almost gnawed through at its waist. */
function drawStump(): string[] {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let waist = Math.abs(y - 30) / 30;
			let half = 4 + waist * waist * 9 + Math.sin(y * 0.6) * 0.8;
			let across = x - 15.5 - Math.sin(y * 0.1) * 1.5;
			if (y > 61 || Math.abs(across) > half) return null;
			if (Math.abs(across) > half - 1 || y === 61) return "0";
			if (y > 21 && y < 39) return (y + Math.floor(x / 3)) % 5 === 0 ? "f" : "e";
			let fiber = (across / half) * 3 + Math.sin(y * 0.16);
			if (Math.abs(fiber - Math.round(fiber)) < 0.14) return "c";
			if (across < -half * 0.35) return "a";
			return across < half * 0.4 ? "b" : "c";
		})
		.grid();
}

/** The pillar, a tile wide and two tall. */
export const NIDHOGG_PILLAR: Bitmap = drawn(drawStump(), {
	0: "#180e18",
	a: "#b48a68",
	b: "#7c5848",
	c: "#4c3438",
	e: "#e4c48c",
	f: "#a87c50",
});
