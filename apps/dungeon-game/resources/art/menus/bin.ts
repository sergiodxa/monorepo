/**
 * The bin on the button that deletes a game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The bin, in one color: the one of the text of its button. */
export const BIN = Bitmap.parse(
	[
		"...ooo...",
		".ooooooo.",
		".........",
		".ooooooo.",
		".o.o.o.o.",
		".o.o.o.o.",
		".o.o.o.o.",
		".o.o.o.o.",
		".ooooooo.",
	],
	{ palettes: { default: { o: "#ffffff" } } },
);
