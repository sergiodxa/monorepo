/**
 * The icon of the button that talks to somebody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** A balloon with words in it. */
export const TALK = Bitmap.parse(
	[
		"................",
		"...oooooooooo...",
		"..owwwwwwwwwwo..",
		".owwwwwwwwwwwwo.",
		".owwwwwwwwwwwwo.",
		".owwddwddwddwwo.",
		".owwddwddwddwwo.",
		".owwwwwwwwwwwlo.",
		".owwwwwwwwwwllo.",
		"..owwwwwwwlllo..",
		"...ooowwlooooo..",
		".....owwlo......",
		".....owlo.......",
		"....owlo........",
		"....ooo.........",
		"................",
	],
	{ palettes: INK },
);
