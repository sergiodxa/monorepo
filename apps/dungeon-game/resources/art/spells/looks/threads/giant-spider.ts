/**
 * The icon of the spell named giant spider, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { THREAD_ICONS } from "./colors";

/** The icon of the spell named giant spider. */
export const GIANT_SPIDER = Bitmap.parse(
	[
		"..oo...oo...oo..",
		".oyyoooiioooyyo.",
		"oyyyyiiiiiiyyyyo",
		"oyooiiiyyiiiooyo",
		"oyyoiiiiiiiioyyo",
		"oyyyiiyYYyibyyyo",
		"yyooiiiiiibbooyy",
		"yooooiiyybbooooy",
		"oyyyyyooooyyyyyo",
		"oyooowwwwiioooyo",
		"yyooowowwoioooyy",
		"yooyywowwoiyyooy",
		"o.oyowwwwiioyo.o",
		".oyyoowYYiooyyo.",
		".oyo..oooo..oyo.",
		"..o..........o..",
	],
	{ palettes: THREAD_ICONS },
);
