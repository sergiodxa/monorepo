/**
 * The hoop every ring is drawn over, which takes the metal of each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GOLD } from "./metals";

/** The hoop of a ring, as wide as an icon. */
export const HOOP = Bitmap.parse(
	[
		"....baaaaA......",
		"...ba....aA.....",
		"..ba......aA....",
		"..ba......aA....",
		"..ba......aA....",
		"..aa......AA....",
		"...aa....AA.....",
		"....aAAAAA......",
	],
	{
		palettes: { default: { "light metal": GOLD[0], metal: GOLD[1], "dark metal": GOLD[2] } },
		keys: { b: "light metal", a: "metal", A: "dark metal" },
	},
);
