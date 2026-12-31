/**
 * What stands on the frame around the words of a god.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GOD_COLORS } from "./god-colors";

/** The sun over the frame. */
export const GOD_CREST = Bitmap.parse(
	[
		"............k............",
		"....k......kwk......k....",
		"...kwk.....kwk.....kgk...",
		"....kwk...kwwgk...kgk....",
		".....kwkkkkkkkkkkkgk.....",
		".kk...kkkwwwwwgggkk...kk.",
		"kwwkk.kwwwwwwgggggk.kkgsk",
		".kkwwkwwwwwwgggggggkgskk.",
		"...kkkwwwwwgggggggskkk...",
		".....kwwwwggggggsssk.....",
		".....kkkkkkkkkkkkkkk.....",
	],
	{ palettes: GOD_COLORS },
);
