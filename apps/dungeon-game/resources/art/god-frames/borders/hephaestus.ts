/**
 * The border of Hephaestus, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const HEPHAESTUS_BORDER = Bitmap.parse(
	[
		"dddddddddddddddd",
		"mmmmmmmmmmmmmmmm",
		"mmbbmmmmmmmmbbmm",
		"mmbkmmmmmmmmbkmm",
		"mmmmmmmmmmmmmmmm",
		"dddddddddddddddd",
		"kkkkbbbbbbbmkkkk",
		"...kbmmmmmmdk...",
		"...kbmmmmmmdk...",
		"...kmdddddddk...",
		"...kkkkkkkkkk...",
	],
	{ palettes: IN_LIGHT },
);
