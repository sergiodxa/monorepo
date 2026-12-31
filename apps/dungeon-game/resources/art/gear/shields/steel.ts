/**
 * The shield of steel as the character holds it, from the front: a kite with a cross on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The colors of the shield, with the outline of everything held in a hand. */
const COLORS = { o: "#1d1626", b: "#ffffff", a: "#a8c0e0", g: "#3c68c0", r: "#ffd048" };

/** The shield of steel. */
export const STEEL_SHIELD = Bitmap.parse(
	[
		"oooo..oooo",
		"obbboobbbo",
		"obgbrrbgbo",
		"obggrrggbo",
		"obrrrrrrbo",
		"obggrrggbo",
		"oabgrrgbao",
		".oabrrbao.",
		"..oabbao..",
		"...oooo...",
	],
	{ palettes: { default: COLORS } },
);
