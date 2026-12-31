/**
 * The horn as a hand holds it beside a scepter, small enough to leave the body in sight. It is drawn once for
 * every metal, and each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OBJECT_PALETTES } from "./palettes";

/** The horn, with its mouth and its rings of metal. */
export const HORN = Bitmap.parse(
	[
		".ooo.....",
		"oGgGo....",
		"owwdo....",
		"owwdo..oo",
		"oxywdoogo",
		".owwggdgo",
		"..owgGdo.",
		"...oooo..",
	],
	{ palettes: OBJECT_PALETTES },
);
