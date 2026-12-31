/**
 * The icon of the spell named wolf, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COAT_ICONS } from "./colors";

/** The icon of the spell named wolf. */
export const WOLF = Bitmap.parse(
	[
		"................",
		".oo..........oo.",
		".oao........oao.",
		".oabo......obao.",
		".oacbo.oo.obcao.",
		".oaabbooaobbaao.",
		".oaaaaaaaaaaaao.",
		".oaeeaaaaaaeeao.",
		".obakeaaaaekabo.",
		"..obaaaaaaaabo..",
		"..oobffkkffboo..",
		".ojjofffffofjjo.",
		"ojJjjoffffojjJjo",
		".oojJjjoojjjJoo.",
		"...ojJjyyjJjo...",
		"....oooooooo....",
	],
	{ palettes: COAT_ICONS },
);
