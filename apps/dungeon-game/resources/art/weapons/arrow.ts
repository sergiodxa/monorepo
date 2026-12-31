/**
 * The arrow of a bow, flying to the right. It is drawn once for every metal: its point is of the metal and its
 * feathers have a color for each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_COLORS } from "./palettes";

/** The colors of the arrow in each metal: its point, over wood of one color, and its feathers. */
const PALETTES = {
	default: { ...METAL_COLORS.iron, k: "#b88850", w: "#d8d0c0" },
	steel: { ...METAL_COLORS.steel, k: "#b88850", w: "#78a8f0" },
	orichalcum: { ...METAL_COLORS.orichalcum, k: "#b88850", w: "#58f0e0" },
};

/** The arrow, in iron as it is. */
export const ARROW = Bitmap.parse(
	["oo.........oo..", "owwo.......obbo", ".owkkkkkkkkkaab", "owwo.......oAAo", "oo.........oo.."],
	{ palettes: PALETTES },
);
