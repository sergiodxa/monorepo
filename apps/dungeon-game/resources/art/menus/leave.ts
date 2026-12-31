/**
 * The cross that leaves the choice of a style.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GOLD } from "./gold";

/** The mark that leaves the choice. */
export const LEAVE = Bitmap.parse(
	[
		"ooo...ooo",
		"owwo.owwo",
		"ogwwowwgo",
		".oggwwgo.",
		"..owwgo..",
		".owwggwo.",
		"owwgoggwo",
		"oggo.oggo",
		"ooo...ooo",
	],
	{ palettes: GOLD },
);
