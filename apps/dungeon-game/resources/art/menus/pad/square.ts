/**
 * The square button of a controller, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAD_COLORS } from "./colors";

/** The button of the first spell, whose color is the palette `square`. */
export const SQUARE = Bitmap.parse(
	[
		"....ooooo....",
		"..oolllllo...",
		".olkkkkkkko..",
		".okxxxxxxko..",
		"olkxkkkkxkko.",
		"okkxkkkkxkko.",
		"okkxkkkkxkko.",
		"okkxkkkkxkko.",
		".okxxxxxxko..",
		".okkkkkkkko..",
		"..ookkkkoo...",
		"....oooo.....",
	],
	{ palettes: PAD_COLORS },
);
