/**
 * A crystal of the third size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { CRYSTAL_COLORS } from "./crystal-colors";

/** A whole crystal. */
export const CRYSTAL = Bitmap.parse(
	[
		"....o....",
		"...owo...",
		"..owxyo..",
		".owwxyyo.",
		".owxxyyo.",
		".owxxyyo.",
		".oxxxyyo.",
		".oxxyyyo.",
		"..oxyyo..",
		"...oyo...",
		"....o....",
	],
	{ palettes: CRYSTAL_COLORS },
);
