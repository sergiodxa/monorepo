/**
 * The skull as a hand holds it beside a scepter, small enough to leave the body in sight. It is drawn once for
 * every metal, and each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OBJECT_PALETTES } from "./palettes";

/** The skull, with a band of metal and the crystal's light in its eyes. */
export const SKULL = Bitmap.parse(
	[
		".ooooo.",
		"owwwwdo",
		"ogrggGo",
		"owowodo",
		"owywydo",
		"owwowdo",
		".owwdo.",
		".odwdo.",
		"..ooo..",
	],
	{ palettes: OBJECT_PALETTES },
);
