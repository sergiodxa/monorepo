/**
 * The mark of a game whose character has only one life, in the list of the games.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A heart with a one in it, in the red of the hearts of the character. */
export const ONE_LIFE = Bitmap.parse(
	[
		"..rr...rr..",
		".rrrr.rrrr.",
		"rrrrrwrrrrr",
		"rrrrwwrrrrr",
		"rrrrrwrrrrr",
		".rrrrwrrrr.",
		"..rrwwwrr..",
		"...rrrrr...",
		"....rrr....",
		".....r.....",
	],
	{ palettes: { default: { r: "#e84838", w: "#ffffff" } } },
);
