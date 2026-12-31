/**
 * The gloves somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A pair of red gloves. */
export const GLOVES = Bitmap.parse(
	[
		"..ooo...ooo.",
		".orrRo.orrRo",
		"orrrRoorrrRo",
		"orrrRoorrrRo",
		"oorrRooorrRo",
		".orRo..orRo.",
		".owWo..owWo.",
		".oooo..oooo.",
	],
	{ palettes: ASKED_COLORS },
);
