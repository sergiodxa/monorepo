/**
 * The crystal beside the crystals the character carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAUSE_COLORS } from "./colors";

/** A crystal lit from the left. */
export const CRYSTAL = Bitmap.parse(
	[
		"....oo....",
		"...owco...",
		"..owccbo..",
		"..owccbo..",
		"..occbbo..",
		"..occbbo..",
		"..ocbbdo..",
		"..ocbbdo..",
		"...obdo...",
		"....oo....",
	],
	{ palettes: PAUSE_COLORS },
);
