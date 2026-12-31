/**
 * The icon of the spell named eclipse, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { DARKNESS_ICONS } from "./colors";

/** The icon of the spell named eclipse. */
export const ECLIPSE = Bitmap.parse(
	[
		".......o........",
		"......opo.......",
		".oo...opo...oo..",
		".opo.ooooo.opo..",
		"..oooPPPPPooo...",
		"...oPKKKKKPpo...",
		"..oPKKKKKKKppo..",
		"ooPKKKKKKKKKpwoo",
		"ppPKKKKKKKKKpwwp",
		"ooPKKKKKKKKKpwoo",
		"..oPKKKKKKKpwo..",
		"...oPpKKKppwo...",
		"..ooopwwwwooo...",
		".opo.ooooo.opo..",
		".oo...opo...oo..",
		".......o........",
	],
	{ palettes: DARKNESS_ICONS },
);
