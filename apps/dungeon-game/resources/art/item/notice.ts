/**
 * The sign that a foe has seen the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SPEECH } from "./speech-colors";

/** The bubble over a foe that has just noticed the character. */
export const NOTICE = Bitmap.parse(
	[
		".ooooooooo.",
		"owwwwwwwwwo",
		"owwwrrRwwwo",
		"owwwrrRwwwo",
		"owwwrrRwwwo",
		"owwwrrRwwwo",
		"owwwwwwwwwo",
		"owwwrrRwwwo",
		"owwwrrRwwso",
		"ossssssssso",
		".ooooooooo.",
	],
	{ palettes: SPEECH },
);
