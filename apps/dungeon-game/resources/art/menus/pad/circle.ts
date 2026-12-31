/**
 * The circle button of a controller, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAD_COLORS } from "./colors";

/** The button of the third spell, which also goes back, whose color is the palette `circle`. */
export const CIRCLE = Bitmap.parse(
	[
		"....ooooo....",
		"..oolllllo...",
		".olkkxxkkko..",
		".okkxkkxkko..",
		"olkxkkkkxkko.",
		"okkxkkkkxkko.",
		"okkxkkkkxkko.",
		"okkxkkkkxkko.",
		".okkxkkxkko..",
		".okkkxxkkko..",
		"..ookkkkoo...",
		"....oooo.....",
	],
	{ palettes: PAD_COLORS },
);
