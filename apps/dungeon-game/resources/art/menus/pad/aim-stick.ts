/**
 * The right stick of a controller, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAD_COLORS } from "./colors";

/** The right stick, seen from above with its own letter. */
export const AIM_STICK = Bitmap.parse(
	[
		"....ooooo....",
		"..oolllllo...",
		".olkkkkkkko..",
		".okwwwkkkko..",
		"olkwkkwkkkko.",
		"okkwkkwkkkko.",
		"okkwwwkkkkko.",
		"okkwkwkkkkko.",
		".okwkkwkkko..",
		".okkkkkkkko..",
		"..ookkkkoo...",
		"....oooo.....",
	],
	{ palettes: PAD_COLORS },
);
