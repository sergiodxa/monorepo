/**
 * The map somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A folded map, marked in several colors. */
export const MAP = Bitmap.parse(
	[
		".oooooooooo.",
		"owwwwowwwwWo",
		"owrwwowwuwWo",
		"owwrwowuwwWo",
		"owwwroowwwWo",
		"owgwwrwrwwWo",
		"owwgwowwrwWo",
		"oWWWWoWWWWWo",
		".oooooooooo.",
	],
	{ palettes: ASKED_COLORS },
);
