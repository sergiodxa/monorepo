/**
 * The icon of the spell named web, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { THREAD_ICONS } from "./colors";

/** The icon of the spell named web. */
export const WEB = Bitmap.parse(
	[
		".oooooooooooooo.",
		"oywwwwwwwwwwwwyo",
		"owwwwoobbooooiio",
		"owwowwobo.oiioo.",
		"owwwowwwoooio...",
		"owowwbbwwwoio...",
		"owoowbooowwiio..",
		"owbbwwo.ooowyoo.",
		"owboowooiiiiwwwo",
		"owo.owwoioooooo.",
		"owoooowoio......",
		"owoiiiiwio......",
		"owoiooiywo......",
		"owio..oowo......",
		"oyio...owo......",
		".oo.....o.......",
	],
	{ palettes: THREAD_ICONS },
);
