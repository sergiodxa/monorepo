/**
 * The letter somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A letter closed with red wax. */
export const LETTER = Bitmap.parse(
	[
		"oooooooooooo",
		"oowwwwwwwwoo",
		"owoowwwwoowo",
		"owwwoooowwwo",
		"owwwwrrwwwwo",
		"owwwwRRwwwWo",
		"oWWWWWWWWWWo",
		"oooooooooooo",
	],
	{ palettes: ASKED_COLORS },
);
