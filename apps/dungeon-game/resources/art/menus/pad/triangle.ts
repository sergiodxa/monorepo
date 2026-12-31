/**
 * The triangle button of a controller, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAD_COLORS } from "./colors";

/** The button of the second spell, whose color is the palette `triangle`. */
export const TRIANGLE = Bitmap.parse(
	[
		"....ooooo....",
		"..oolllllo...",
		".olkkxxkkko..",
		".okkkxxkkko..",
		"olkkxkkxkkko.",
		"okkkxkkxkkko.",
		"okkxkkkkxkko.",
		"okkxkkkkxkko.",
		".okxxxxxxko..",
		".okkkkkkkko..",
		"..ookkkkoo...",
		"....oooo.....",
	],
	{ palettes: PAD_COLORS },
);
