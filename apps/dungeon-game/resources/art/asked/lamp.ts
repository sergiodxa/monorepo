/**
 * The lamp somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A lamp with its flame lit. */
export const LAMP = Bitmap.parse(
	[
		"....ooo....",
		"...oYoYo...",
		"...ooooo...",
		"..oYYYYYo..",
		"..osyyySo..",
		"..osywySo..",
		"..osyyySo..",
		"..osyYySo..",
		"..oYYYYYo..",
		"..ooooooo..",
	],
	{ palettes: ASKED_COLORS },
);
