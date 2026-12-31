/**
 * The cord every amulet hangs from, which takes the colors of each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GOLD } from "./metals";

/** The cord of an amulet, as wide as an icon. */
export const CORD = Bitmap.parse(
	[
		"...ba......aA...",
		"..b..........A..",
		"..b..........A..",
		"...b........A...",
		"....ba....aA....",
		"......baaA......",
	],
	{
		palettes: { default: { "light metal": GOLD[0], metal: GOLD[1], "dark metal": GOLD[2] } },
		keys: { b: "light metal", a: "metal", A: "dark metal" },
	},
);
