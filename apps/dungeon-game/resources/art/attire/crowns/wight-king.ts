/**
 * The crown of the wight king, as the character wears it.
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
		i: "#ffffff",
		j: "#b0e8ff",
		J: "#60a8e8",
		K: "#3460a8",
		g: "#ffe080",
		G: "#b07830",
	},
};

/** The crown of the wight king. */
export const WIGHT_KING: CrownShape = {
	colors: PALETTES.default,
	front: mirrored(
		Bitmap.parse(
			[
				"......i",
				"......i",
				"...i..i",
				"...ij.i",
				"i..ij.i",
				"ij.ijii",
				"ijjiiji",
				"ggggggg",
				"GGGGGGG",
			],
			{ palettes: PALETTES },
		),
		{ i: "j", j: "J" },
	),
};
