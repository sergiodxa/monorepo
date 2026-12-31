/**
 * The arrows of a controller, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAD_COLORS } from "./colors";

/** The four arrows, with the ones to the left and to the right lit. */
export const ARROWS = Bitmap.parse(
	[
		"....ooooo....",
		"...olllllo...",
		"...olkkklo...",
		"oooolkkkloooo",
		"olllllklllllo",
		"olkwkkkkkwklo",
		"olwwkkkkkwwlo",
		"olkwkkkkkwklo",
		"olllllklllllo",
		"oooolkkkloooo",
		"...olkkklo...",
		"...olllllo...",
		"....ooooo....",
	],
	{ palettes: PAD_COLORS },
);
