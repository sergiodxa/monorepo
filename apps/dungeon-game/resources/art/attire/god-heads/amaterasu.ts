/**
 * What the set of Amaterasu puts on the head, as the character wears it. From behind it is the front without its
 * gems.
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
		w: "#ffffff",
		y: "#fff08c",
		Y: "#ffbc38",
		O: "#e07830",
		r: "#f04848",
		R: "#a82840",
	},
};

/** What the set of Amaterasu puts on the head. */
export const AMATERASU_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { r: "Y", R: "O" },
	front: Bitmap.parse(
		[
			".......y........",
			"..y....y....y...",
			"...y..yyy..y....",
			"y...yyrrrYY...Y.",
			".y.yyrrrrrYY.Y..",
			"..yYyrrrrRYOY...",
			"y.yYYrrrRRYOO.Y.",
			".yyyYYrRRYYYYY..",
			".YYYYYYYYYYYYO..",
			".OOOOOOOOOOOOO..",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"............y...",
			"......y....y..y.",
			"...y...y..y..y..",
			"y...y..yy..yrr..",
			".y..yy.yY.yyrrr.",
			"..y.yYyYYyYyrrR.",
			"y..yyYYYYYYYrrR.",
			".yyyyYYyyYYYYRY.",
			".YYYYYYYYYYYYYO.",
			".OOOOOOOOOOOOOO.",
		],
		{ palettes: PALETTES },
	),
};
