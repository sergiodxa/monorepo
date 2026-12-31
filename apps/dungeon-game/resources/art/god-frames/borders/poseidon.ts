/**
 * The border of Poseidon, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const POSEIDON_BORDER = Bitmap.parse(
	[
		"dddddddddddddddd",
		"ddddmmdddddddddd",
		"mmddddddddddddmm",
		"mmmmddddddddmmmm",
		"bbbmmmddddmmmbbb",
		"..bbmmmmmmmbb...",
		"...bbmmmmmmmb...",
		"....bbmmbbmmb...",
		".....bbb..bmb...",
		".......b..bb....",
		".......bbbb.....",
	],
	{ palettes: IN_LIGHT },
);
