/**
 * The shield of orichalcum as the character holds it, from the front: a kite with wings and a stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The colors of the shield, with the outline of everything held in a hand. */
const COLORS = {
	o: "#40202c",
	b: "#fffbc8",
	y: "#ffd048",
	a: "#e08828",
	A: "#b06c20",
	r: "#58f0e0",
};

/** The shield of orichalcum. */
export const ORICHALCUM_SHIELD = Bitmap.parse(
	[
		"o........o",
		"oyo.oo.oAo",
		"obyobyoyAo",
		"obyybyyyAo",
		"obyyrryyAo",
		"obyyrryaAo",
		".obyyyaAo.",
		"..obyaAo..",
		"...oyAo...",
		"....oo....",
	],
	{ palettes: { default: COLORS } },
);
