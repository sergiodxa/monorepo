/**
 * The touchpad of a controller, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAD_COLORS } from "./colors";

/** The touchpad, seen from above with a finger's place lit. */
export const TOUCHPAD = Bitmap.parse(
	[
		"..oooooooooooooo..",
		".ollllllllllllllo.",
		"olkkkkkkkkkkkkkkko",
		"okkkkkkkwwkkkkkkko",
		"okkkkkkwwwwkkkkkko",
		"okkkkkkwwwwkkkkkko",
		"okkkkkkkwwkkkkkkko",
		"okkkkkkkkkkkkkkkko",
		".okkkkkkkkkkkkkko.",
		"..okkkkkkkkkkkko..",
		"...oooooooooooo...",
	],
	{ palettes: PAD_COLORS },
);
