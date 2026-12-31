/**
 * The mark of a passage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MAP_COLORS } from "./colors";

/** A door of stone with a green light inside. */
export const PASSAGE = Bitmap.parse(
	[
		"..ooooo..",
		".ossssso.",
		"osoooooso",
		"osoggooso",
		"osogggoso",
		"osoggooso",
		"osoooooso",
		"ooooooooo",
	],
	{ palettes: MAP_COLORS },
);
