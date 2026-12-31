/**
 * The mark of a chest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MAP_COLORS } from "./colors";

/** A chest shut. */
export const CHEST = Bitmap.parse(
	[
		".ooooooo.",
		"obbbbbbbo",
		"okkkkkkko",
		"ooooyoooo",
		"obbbybbbo",
		"obbbbbbbo",
		"okkkkkkko",
		"ooooooooo",
	],
	{ palettes: MAP_COLORS },
);
