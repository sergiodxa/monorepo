/**
 * The button somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A gold button with its holes. */
export const BUTTON = Bitmap.parse(
	[
		"..oooooo..",
		".oyyyyyYo.",
		"oyyooooyYo",
		"oyoYooYoYo",
		"oyoYYYYoYo",
		"oyoYooYoYo",
		"oyyooooYYo",
		".oYYYYYYo.",
		"..oooooo..",
	],
	{ palettes: ASKED_COLORS },
);
