/**
 * The mark of the bag left behind after a fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MAP_COLORS } from "./colors";

/** A tied bag. */
export const BAG = Bitmap.parse(
	[
		"..ooooo..",
		"...obo...",
		"..oyyyo..",
		".obbbbko.",
		"obwbbbbko",
		"obbbbbkko",
		"okbbbkkko",
		".ooooooo.",
	],
	{ palettes: MAP_COLORS },
);
