/**
 * The blade the warrior holds, with its point to the right.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ALLY_COLORS } from "../bones";

/** The blade. */
export const BLADE = Bitmap.parse(
	[
		"...oo...........",
		"oooomoooooooooo.",
		"ohhomwmmmmmmmmMo",
		"oooomMMMMMMMMoo.",
		"...oooooooooo...",
	],
	{ palettes: ALLY_COLORS },
);
