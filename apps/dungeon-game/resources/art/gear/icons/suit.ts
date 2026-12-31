/**
 * The icon of armor of steel, with a palette for each paint.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { coatsOf } from "../coats";

/** A whole suit, with large shoulder plates, a raised collar and plates on the hips. */
export const SUIT_ICON = Bitmap.parse(
	[
		".....oooooo.....",
		".oooobaaaAoooo..",
		"obbbaooooooaaAo.",
		"obbaaobbaAoaaAAo",
		"obaaaobapaAoaAAo",
		"oppppobpqaAoqqqo",
		"obaaAobpqaAoaAAo",
		".oooobapqaAAooo.",
		"....obapqaAAo...",
		"....oaapqaAAo...",
		"....okkggkkko...",
		"...obbaoobaaAo..",
		"..obbaaoobaaAAo.",
		"..oppppooqqqqqo.",
		"..oaaAAooaAAAAo.",
		"...ooooo.ooooo..",
	],
	{ palettes: coatsOf("steel") },
);
