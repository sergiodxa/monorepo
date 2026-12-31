/**
 * The border of Hermes, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const HERMES_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"kkkkkkkkkkkkkkkk",
		"................",
		"bb..............",
		".bbbbb..........",
		"..bbbbbbbb......",
		"mm.mmbbbbbbb....",
		".mbbb.mbbbbbb...",
		"...mbbbb.mbbbb..",
		".....mmbbbbbbm..",
		"........mmmmm...",
	],
	{ palettes: IN_LIGHT },
);
