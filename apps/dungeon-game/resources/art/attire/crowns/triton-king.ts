/**
 * The crown of the triton king, as the character wears it.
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
		r: "#ff8c78",
		R: "#d84058",
		D: "#8c2444",
		w: "#ffffff",
		W: "#d8c8e0",
		y: "#ffe08c",
		Y: "#b87c38",
	},
};

/** The crown of the triton king. */
export const TRITON_KING: CrownShape = {
	colors: PALETTES.default,
	front: Bitmap.parse(
		[
			".w....wW....w.",
			".r.w..rR..w.R.",
			".rr.r.rR.R.RR.",
			"..r.rrrRRR.R..",
			".wrr..rR..RRw.",
			"..rrr.rR.RRR..",
			"w.rRrrRRRRDR.w",
			"wWyywWyywWyywW",
			"YYYYYYYYYYYYYY",
		],
		{ palettes: PALETTES },
	),
};
