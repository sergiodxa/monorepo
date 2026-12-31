/**
 * The left stick of a controller, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAD_COLORS } from "./colors";

/** The left stick, seen from above with the letter a PlayStation game marks it with. */
export const MOVE_STICK = Bitmap.parse(
	[
		"....ooooo....",
		"..oolllllo...",
		".olkkkkkkko..",
		".okkwkkkkko..",
		"olkkwkkkkkko.",
		"okkkwkkkkkko.",
		"okkkwkkkkkko.",
		"okkkwwwwkkko.",
		".okkkkkkkko..",
		".okkkkkkkko..",
		"..ookkkkoo...",
		"....oooo.....",
	],
	{ palettes: PAD_COLORS },
);
