/**
 * The frame around the words of a god.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GOD_COLORS } from "./god-colors";

/** Gold with a point on each corner and a sun over it. */
export const GOD_FRAME = Bitmap.parse(
	[
		"....k.......k....",
		"...kwk.....kwk...",
		"..kwwgk...kgwsk..",
		".kwwgggkkkgggssk.",
		"kwwgggswwwsgggssk",
		".kgggskgggksgssk.",
		"..kgskkkkkkkssk..",
		"...kkknnnnnkkk...",
		"...kwgknnnkgsk...",
		"...kkknnnnnkkk...",
		"..kwgkkkkkkkgsk..",
		".kwggskgggksggsk.",
		"kwwgggsssssgggssk",
		".kwwgggkkkgggssk.",
		"..kwwsk...kgssk..",
		"...ksk.....ksk...",
		"....k.......k....",
	],
	{ palettes: GOD_COLORS },
);
