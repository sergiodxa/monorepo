/**
 * What stands on the frame around the words of the Guild.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GUILD_COLORS } from "./guild-colors";

/** The shield of the Guild. */
export const GUILD_CREST = Bitmap.parse(
	[
		"kkkkkkkkkkkkkkk",
		"klllllllmmmmmmk",
		"klkkkkkkkkkkkbk",
		"klkbbbbbbbbbkbk",
		"klkbbbblbbbbkbk",
		"klkblllllllbkbk",
		"klkbblllllbbkbk",
		"klkbbllbllbbkbk",
		".klkblbbblbkbk.",
		".klkbbbbbbbkbk.",
		"..klkbbbbbkbk..",
		"...kmkbbbkbk...",
		"....kmkkkbk....",
		".....kkbkk.....",
		".......k.......",
	],
	{ palettes: GUILD_COLORS },
);
