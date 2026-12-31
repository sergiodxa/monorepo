/**
 * The crown of the goblin king, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";

/** Its colors, by their letters. */
const PALETTES = {
	default: { ...ON_FIGURE, y: "#ffe070", Y: "#c08020", m: "#b8bccc", M: "#686c84", r: "#e04858" },
};

/** The crown of the goblin king. */
export const GOBLIN_KING: CrownShape = {
	colors: PALETTES.default,
	gems: { r: "y" },
	front: Bitmap.parse(
		[
			"............yy",
			".y....y....yY.",
			".yy..yyY..yY..",
			"yyY.yymY..yYY.",
			"yyYyymMYYyyYYy",
			"ymmyyyrryyymmY",
			"YMMYYYYYYYYMMY",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"............yy",
			"y....y.....yY.",
			"yy..yyY...yY..",
			"yyY.ymmY..yYY.",
			"yyYyymMYYyyYYy",
			"ymmyyyyyyymmyr",
			"YMMYYYYYYYMMYY",
		],
		{ palettes: PALETTES },
	),
};
