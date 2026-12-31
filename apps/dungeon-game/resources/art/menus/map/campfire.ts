/**
 * The mark of a fire to rest by.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MAP_COLORS } from "./colors";

/** A fire over its logs. */
export const CAMPFIRE = Bitmap.parse(
	[
		"....o....",
		"...ofo...",
		"..offo...",
		"..ofyfo..",
		".ofyyyfo.",
		".orfyfro.",
		"okkrrrkko",
		".ooooooo.",
	],
	{ palettes: MAP_COLORS },
);
