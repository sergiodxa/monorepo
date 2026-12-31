/**
 * The border of Kagutsuchi, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const KAGUTSUCHI_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"dddddddddddddddd",
		"...mmmbbbbmmm...",
		"..mmbbbbbbbmmm..",
		"..mbbbbbbbbbmm..",
		"..mbbbmbbbbbmm..",
		"..mmbbmmbbbbm...",
		"...mbb.mmbbbm...",
		"...mmb..mbbm....",
		"....mm..mbbm....",
		".....m..mbm.....",
		"........mbm...m.",
		"..m......mm.....",
		".........m......",
	],
	{ palettes: IN_LIGHT },
);
