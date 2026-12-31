/**
 * The button of a controller that pauses, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAD_COLORS } from "./colors";

/** The small button with three lines. */
export const OPTIONS = Bitmap.parse(
	[
		"..ooooooo..",
		".olllllllo.",
		"olkkkkkkkko",
		"okkwwwwwkko",
		"okkkkkkkkko",
		"okkwwwwwkko",
		"okkkkkkkkko",
		"okkwwwwwkko",
		"okkkkkkkkko",
		"okkkkkkkkko",
		".okkkkkkko.",
		"..ooooooo..",
	],
	{ palettes: PAD_COLORS },
);
