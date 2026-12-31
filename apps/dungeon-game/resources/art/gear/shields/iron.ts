/**
 * The shield of iron as the character holds it, from the front: a riveted plate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The colors of the shield, with the outline of everything held in a hand. */
const COLORS = {
	o: "#1d1626",
	l: "#d4dae4",
	a: "#8890a4",
	A: "#5c6478",
	D: "#343a4c",
	M: "#484f62",
};

/** The shield of iron. */
export const IRON_SHIELD = Bitmap.parse(
	[
		"oooooooooo",
		"olaaaaaaAo",
		"oaDaaaaDAo",
		"oalaMMaaAo",
		"oaaMllMaAo",
		"oaaMlAMaAo",
		"oaDaMMaDAo",
		"oaaaaaaAAo",
		".oAAAAAAo.",
		"..oooooo..",
	],
	{ palettes: { default: COLORS } },
);
