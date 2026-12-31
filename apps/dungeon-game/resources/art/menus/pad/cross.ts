/**
 * The cross button of a controller, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAD_COLORS } from "./colors";

/** The button that accepts. */
export const CROSS = Bitmap.parse(
	[
		"....ooooo....",
		"..oolllllo...",
		".olkkkkkkko..",
		".okxkkkkxko..",
		"olkkxkkxkkko.",
		"okkkkxxkkkko.",
		"okkkkxxkkkko.",
		"okkkxkkxkkko.",
		".okxkkkkxko..",
		".okkkkkkkko..",
		"..ookkkkoo...",
		"....oooo.....",
	],
	{ palettes: PAD_COLORS },
);
