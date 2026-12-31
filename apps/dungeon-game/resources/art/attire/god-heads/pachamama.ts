/**
 * What the set of Pachamama puts on the head, as the character wears it.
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
		r: "#f05868",
		R: "#a83058",
		y: "#ffd850",
		t: "#48d0b0",
		T: "#208078",
		p: "#b068d8",
		w: "#fff8e8",
		O: "#e08838",
	},
};

/** What the set of Pachamama puts on the head. */
export const PACHAMAMA_HEAD: CrownShape = {
	colors: PALETTES.default,
	hangs: 4,
	front: mirrored(
		Bitmap.parse(
			[
				"......yy",
				"......yO",
				"....rrrr",
				"..rrrrrr",
				".rtrtrtr",
				".wwwwwww",
				"pypypypy",
				"rrrrrrrr",
				"tttttttt",
				"rt......",
				"rr......",
				"y.......",
				"y.......",
			],
			{ palettes: PALETTES },
		),
		{ r: "R", t: "T" },
	),
	side: Bitmap.parse(
		[
			"......yyO.......",
			"......yOO.......",
			"....rrrrrrR.....",
			"..rrrrrrrrrRR...",
			".rtrtrtrtrtrtR..",
			".wwwwwwwwwwwww..",
			".pypypypypypypy.",
			".rrrrrrrrrrrrrR.",
			".tttttttttttttT.",
			".....rtr........",
			".....rrR........",
			"......y.........",
			"......y.........",
		],
		{ palettes: PALETTES },
	),
};
