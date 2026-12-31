/**
 * The shield of wood as the character holds it, from the front: round planks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The colors of the shield, with the outline of everything held in a hand. */
export const WOOD_SHIELD_COLORS = {
	o: "#1d1626",
	n: "#d8a060",
	k: "#a86c38",
	K: "#6c4020",
	m: "#c0c8d4",
	M: "#788296",
};

/** The shield of wood. */
export const WOOD_SHIELD = Bitmap.parse(
	[
		"..oooooo..",
		".onnKnnko.",
		"onnkKnnkko",
		"onnkKnmkko",
		"onkkmmMkko",
		"onkkmMMkko",
		"onkkKMkkko",
		"onkkKkkkKo",
		".okkKkkKo.",
		"..oooooo..",
	],
	{ palettes: { default: WOOD_SHIELD_COLORS } },
);
