/**
 * The crown of the imp king, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";

/** Its colors, by their letters. */
const PALETTES = {
	default: { ...ON_FIGURE, w: "#fffce0", y: "#ffe050", f: "#ff9030", F: "#e04830", D: "#8c2040" },
};

/** The crown of the imp king. */
export const IMP_KING: CrownShape = {
	colors: PALETTES.default,
	front: Bitmap.parse(
		[
			"......f.......",
			".f....ff....f.",
			".ff..fyf...ff.",
			"..ff.fyyf.fyf.",
			"f.yf.fywf.fyFf",
			"ffyyffywyffyyF",
			"fyywyfywyfywyF",
			"FfyyfFfyfFfyfF",
			"DFFFDFFFFDFFFD",
		],
		{ palettes: PALETTES },
	),
};
