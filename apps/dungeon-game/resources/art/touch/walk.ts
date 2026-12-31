/**
 * The icon of walking.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** The stick inside of its ring. */
export const WALK = Bitmap.parse(
	[
		".....oooooo.....",
		"...oollllmmoo...",
		"..ollooooooomo..",
		".olooddddddoomo.",
		".olodoooooodomo.",
		"olodoowwwwoodomo",
		"olodowwwwwlodomo",
		"olodowwwwwlodomo",
		"olodowwwwwlodomo",
		"omodowwwwllodomo",
		"omodoolllloodomo",
		".omodoooooodomo.",
		".omooddddddoomo.",
		"..ommoooooommo..",
		"...oommmmmmoo...",
		".....oooooo.....",
	],
	{ palettes: INK },
);
