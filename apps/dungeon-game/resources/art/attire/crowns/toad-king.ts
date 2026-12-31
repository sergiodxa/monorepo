/**
 * The crown of the toad king, as the character wears it.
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
		p: "#fff4fc",
		P: "#f4a8d4",
		Q: "#b85c98",
		y: "#ffe060",
		g: "#a0e078",
		G: "#48a060",
		d: "#205c48",
	},
};

/** The crown of the toad king. */
export const TOAD_KING: CrownShape = {
	colors: PALETTES.default,
	front: Bitmap.parse(
		[
			"......pP......",
			"...p..pP..P...",
			"...pP.pP.PP...",
			"....pPpPpPQ...",
			".g..PppyPPQ.G.",
			"ggG.QPyyyPQgGG",
			"gGGgGQPPPQGgGd",
			"dGGdGGQQQGGGdd",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"..........p...",
			".......p.pP.P.",
			"..g....pPpP.PP",
			".gG.g..PPpPpPQ",
			".gGgG...PpyyPQ",
			"ggGgGGg.QPyPQ.",
			"gGGgGGgGGQPPQd",
			"dGGdGGdGGGQQdd",
		],
		{ palettes: PALETTES },
	),
	back: Bitmap.parse(
		[
			"......pP......",
			"...p..pP..P...",
			"...pPgGG.PP...",
			"..g.PgGGdPQg..",
			".gG.gGGGGdgGG.",
			"ggGgGGGGGGgGGG",
			"gGGgGGgGGdGgGd",
			"dGGdGGdGGdGGdd",
		],
		{ palettes: PALETTES },
	),
};
