/**
 * The icon of the button that goes up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** Steps up to the right, with an arrow. */
export const UP = Bitmap.parse(
	[
		"...oo...........",
		"..owwo......oooo",
		".owwwwo.....ollo",
		"owwwwwwo....ommo",
		"ooowwooo....ommo",
		"..owwo...oooommo",
		"..owwo...olllmmo",
		"..owwo...ommmmmo",
		"..oooo...ommmmmo",
		"......oooommmmmo",
		"......olllmmmmmo",
		"......ommmmmmmmo",
		"...ooooommmmmmmo",
		"...ollllmmmmmmmo",
		"...ommmmmmmmmmmo",
		"...ooooooooooooo",
	],
	{ palettes: INK },
);
