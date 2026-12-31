/**
 * What the set of Cernunnos puts on the head, as the character wears it. From behind it is the front without its
 * gems.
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
		i: "#fff0cc",
		I: "#c89c68",
		J: "#805838",
		g: "#a0e060",
		G: "#489048",
		D: "#28583c",
		r: "#f05858",
	},
};

/** What the set of Cernunnos puts on the head. */
export const CERNUNNOS_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { r: "g" },
	front: mirrored(
		Bitmap.parse(
			[
				"i..i.....",
				"iI.iI.i..",
				".I..IiI..",
				"iiI.II...",
				"..iIIJ...",
				"....IJ.g.",
				"..g.IJgGg",
				".gGgGgGgr",
				".DDDDDDDD",
			],
			{ palettes: PALETTES },
		),
		{ i: "i", g: "G" },
	),
	side: Bitmap.parse(
		[
			"i...i....i........",
			"iI..iI..iI........",
			".iI..iI.iI........",
			"..iI..iIII........",
			"...iiIIIIJ........",
			".......iIJ...g....",
			"..g..g..IJg.gGg...",
			".gGggGggGgGggGgrr.",
			".DDDDDDDDDDDDDDDD.",
		],
		{ palettes: PALETTES },
	),
};
