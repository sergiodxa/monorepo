/**
 * What the set of Pollux puts on the head, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";
import { mirrored } from "../mirrored";

/** Its colors, by their letters. */
const PALETTES = {
	default: {
		...ON_FIGURE,
		y: "#fff4a0",
		Y: "#f0b840",
		g: "#a8d868",
		G: "#5c9c48",
		r: "#e06050",
		R: "#983848",
		b: "#9cd8ff",
	},
};

/** What the set of Pollux puts on the head. */
export const POLLUX_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { y: "g", b: "G" },
	front: mirrored(
		Bitmap.parse(["...y...", "..yyy..", "g..y..g", "gG.G.gG", "GgGgGgG", "rrrrrrr", "RRRRRRR"], {
			palettes: PALETTES,
		}),
		{ g: "G", y: "b", r: "R" },
	),
	side: Bitmap.parse(
		[
			"..........y...",
			".........yyy..",
			"g..g..g...y.g.",
			"gG.gG.gG.gG.gG",
			"GgGgGgGgGgGgGg",
			"rrrrrrrrrrrrrr",
			"RRRRRRRRRRRRRR",
		],
		{ palettes: PALETTES },
	),
};
