/**
 * The crown of the lizardman king, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";

/** Its colors, by their letters. */
const PALETTES = {
	default: {
		...ON_FIGURE,
		g: "#b8e868",
		G: "#5c9848",
		d: "#305c38",
		k: "#b87848",
		K: "#6c3c24",
		c: "#a0f8ff",
		C: "#38a8c8",
	},
};

/** The crown of the lizardman king. */
export const LIZARDMAN_KING: CrownShape = {
	colors: PALETTES.default,
	gems: { c: "k", C: "K" },
	front: Bitmap.parse(
		[
			"..k........k..",
			"..kK.g..G..kK.",
			"..kK.gG.gG.kK.",
			"g.gG.gGgG.gG.G",
			".gGgGgGgGgGgG.",
			".gGgGdGgGdGgd.",
			"kkgkkcccckkgkK",
			"KKGKKcCCCKKGKK",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"..k.....k.....",
			"..kK.g..kK..g.",
			"..kK.gG.kK.gG.",
			"g.gG.gGgGg.gG.",
			".gGgGgGgGgGgG.",
			".gGgGdGgGdGgd.",
			"kkgkkkgkkkgkcc",
			"KKGKKKGKKKGKCC",
		],
		{ palettes: PALETTES },
	),
};
