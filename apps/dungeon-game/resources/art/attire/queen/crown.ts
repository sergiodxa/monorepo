/**
 * The crown of Tiamat, of gold and horns with the ice of her white head standing on it, as the character wears it.
 * From behind it is the front without its gems.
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
		g: "#ffe48c",
		G: "#e0a83c",
		W: "#ffffff",
		i: "#98e0ff",
		L: "#5c94f0",
		l: "#2c50b8",
		t: "#48c8c0",
	},
};

/** The crown of Tiamat, of gold and horns with the ice of her white head standing on it. */
export const QUEEN_CROWN: CrownShape = {
	colors: PALETTES.default,
	gems: { L: "g", l: "G" },
	front: Bitmap.parse(
		[
			".......Wi.......",
			".......Wi.......",
			"...Wi.WWii.Wi...",
			"g..Wi..Wi..Wi..g",
			"gG.Wi..Wi..Wi.gG",
			".ggggggLlgggGGG.",
			"..GtGGgLlgGGtG..",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			".........Wi.....",
			".........Wi.....",
			"...Wi...WWi..Wi.",
			"g..Wi....Wi..Wi.",
			"gG.Wi....Wi..Wi.",
			".gggggggggggggLl",
			"..GtGGGtGGGGGGLl",
		],
		{ palettes: PALETTES },
	),
};
