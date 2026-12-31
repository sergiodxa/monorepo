/**
 * The icon of the button that goes down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** Steps down to the right, with an arrow. */
export const DOWN = Bitmap.parse(
	[
		"........oooo....",
		"oooo....owwo....",
		"ollo....owwo....",
		"ommo....owwo....",
		"ommo..ooowwooo..",
		"ommoooowwwwwwo..",
		"ommllloowwwwo...",
		"ommmmmooowwo....",
		"ommmmmo..oo.....",
		"ommmmmoooo......",
		"ommmmmlllo......",
		"ommmmmmmmo......",
		"ommmmmmmmoooo...",
		"ommmmmmmmlllo...",
		"ommmmmmmmmmmo...",
		"ooooooooooooo...",
	],
	{ palettes: INK },
);
