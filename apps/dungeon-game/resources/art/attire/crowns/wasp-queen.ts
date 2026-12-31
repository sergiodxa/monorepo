/**
 * The crown of the wasp queen, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";

/** Its colors, by their letters. */
const PALETTES = {
	default: { ...ON_FIGURE, y: "#fff088", a: "#f8b030", A: "#b06818", h: "#5c3418" },
};

/** The crown of the wasp queen. */
export const WASP_QUEEN: CrownShape = {
	colors: PALETTES.default,
	front: Bitmap.parse(
		[
			"......yy......",
			"..y..yaaA..y..",
			".yaA.ahhA.yaA.",
			".ahAyaaaAAahA.",
			"yaaAahhahhAaaA",
			"ahhaahhahhahhA",
			"aaaaaaaaaaaaaA",
			"AAAAAAAAAAAAAA",
		],
		{ palettes: PALETTES },
	),
};
