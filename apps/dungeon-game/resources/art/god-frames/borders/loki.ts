/**
 * The border of Loki, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const LOKI_BORDER = Bitmap.parse(
	[
		"dddddddddddddddd",
		"k......kk......k",
		"bkk..kkmmkk..kkb",
		"bbbkkmmmmmmkkbbb",
		"bbbkkmmmmmmkkbbb",
		".kbbkmk..kmmkbk.",
		"..bbbk....mmmk..",
		"..kbbb....kmmm..",
		".kmkbbk..kbkmmk.",
		"mmmkkbbbbbbkkmmm",
		"mmmkkbbbbbbkkmmm",
		"mkk..kkbbkk..kkm",
	],
	{ palettes: IN_LIGHT },
);
