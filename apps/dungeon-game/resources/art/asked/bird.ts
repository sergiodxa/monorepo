/**
 * The bird somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A small yellow bird. */
export const BIRD = Bitmap.parse(
	[
		"....oooo....",
		"...oyyyYo...",
		"oooyoyyYo...",
		"YYoyyyyYoooo",
		"oooyyyyyyYYo",
		"..oyyYYYyYo.",
		"..oyyyYYYo..",
		"...oYYYYo...",
		"....oYoYo...",
		"....oo.oo...",
	],
	{ palettes: ASKED_COLORS },
);
