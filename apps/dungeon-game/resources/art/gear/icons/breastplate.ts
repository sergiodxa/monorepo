/**
 * The icon of armor of iron, with a palette for each paint.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { coatsOf } from "../coats";

/** A breastplate with small shoulder plates. */
export const BREASTPLATE_ICON = Bitmap.parse(
	[
		"................",
		"...ooo....ooo...",
		"..obbao..oaaAo..",
		".obbaaaooaaaAAo.",
		".obaaabbaaaaAAo.",
		".opppobaaaAopqo.",
		".oaaAobaaaAoaAo.",
		"..ooobapqaaAoo..",
		"....obapqaAAo...",
		"....obapqaAAo...",
		"....oaapqaAAo...",
		".....oapqaAo....",
		"....okkggkkko...",
		"....oAAAAAAAo...",
		".....ooooooo....",
		"................",
	],
	{ palettes: coatsOf("iron") },
);
