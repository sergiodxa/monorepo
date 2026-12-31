/**
 * The crown of the oni king, as the character wears it. From behind it is the front without its gems.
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
		i: "#fff8e0",
		I: "#d0a870",
		y: "#ffe070",
		Y: "#c08028",
		r: "#ff6058",
		R: "#a82840",
	},
};

/** The crown of the oni king. */
export const ONI_KING: CrownShape = {
	colors: PALETTES.default,
	gems: { r: "y", R: "Y" },
	front: mirrored(
		Bitmap.parse(
			[
				"i........",
				"ii.......",
				"iI....i..",
				".iI...iI.",
				".iiI..iI.",
				"..iIyyiyy",
				"..yyyyyyr",
				"..YYYYYYR",
			],
			{ palettes: PALETTES },
		),
		{ i: "i" },
	),
	side: Bitmap.parse(
		[
			"...........i..",
			"...........ii.",
			"..i....i...iI.",
			"..iI...iI..iI.",
			"..iI...iI.iiI.",
			"yyiyyyyiyyiIyy",
			"yyyyyyyyyyyyyr",
			"YYYYYYYYYYYYYR",
		],
		{ palettes: PALETTES },
	),
};
