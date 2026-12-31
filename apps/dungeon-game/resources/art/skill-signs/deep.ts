/**
 * The sign on the medal of a skill, for what earns it, deep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const DEEP = Bitmap.parse(
	[
		"..........",
		".bbb......",
		".mmb......",
		".mmbbb....",
		".mmmmb....",
		".mmmmbbb..",
		".mmmmmmb..",
		".mmmmmmbb.",
		".mmmmmmmm.",
		"..........",
	],
	{ palettes: IN_LIGHT },
);
