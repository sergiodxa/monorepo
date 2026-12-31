/**
 * The crown of the lamia queen, as the character wears it.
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
		g: "#98f0a0",
		G: "#38a868",
		d: "#186048",
		y: "#ffe478",
		Y: "#d09030",
		r: "#ff4058",
	},
};

/** The crown of the lamia queen. */
export const LAMIA_QUEEN: CrownShape = {
	colors: PALETTES.default,
	front: Bitmap.parse(
		[
			".....gggG.....",
			"....grggrG....",
			"....gggGGG....",
			".....gGGG.....",
			"..y...gG...y..",
			".yY..ggGG..yY.",
			"yyYyygGGdyyyYY",
			"gGgGgGgGgGgGgd",
			"YYYYYYYYYYYYYY",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"........gggG..",
			".......gggrgG.",
			".......gGGgggG",
			".y...y.gG.GGd.",
			".yY..yYgG.....",
			"yyYyyyYgGGyyyY",
			"gGgGgGgGgGgGgd",
			"YYYYYYYYYYYYYY",
		],
		{ palettes: PALETTES },
	),
	back: Bitmap.parse(
		[
			".....gggG.....",
			"....gGgGGG....",
			"....gGgGGd....",
			".....gGGd.....",
			"..y...gG...y..",
			".yY..ggGG..yY.",
			"yyYyygGGdyyyYY",
			"gGgGgGgGgGgGgd",
			"YYYYYYYYYYYYYY",
		],
		{ palettes: PALETTES },
	),
};
