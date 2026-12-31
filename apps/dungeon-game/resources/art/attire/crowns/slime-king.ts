/**
 * The crown of the slime king, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";

/** Its colors, by their letters. */
const PALETTES = {
	default: { ...ON_FIGURE, w: "#f4ffd8", g: "#a8f078", G: "#58c050", D: "#2c7840" },
};

/** The crown of the slime king. */
export const SLIME_KING: CrownShape = {
	colors: PALETTES.default,
	hangs: 1,
	front: Bitmap.parse(
		[
			"......gg......",
			"..g...gG...g..",
			".gG..gwGG..gG.",
			".wGG.gGGG.gGGD",
			"gGGGgGGGGgGGGD",
			"gwGGGGwwGGGGGD",
			"GGGDGGGGGDGGDD",
			"D.GG..D..GG.D.",
		],
		{ palettes: PALETTES },
	),
};
