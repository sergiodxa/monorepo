/**
 * The icon of the spell named invisibility, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ILLUSION_ICONS } from "./colors";

/** The icon of the spell named invisibility. */
export const INVISIBILITY = Bitmap.parse(
	[
		"..............oo",
		".............oCo",
		"............oCo.",
		".....oooooooCo..",
		"...oowwwwwoCoo..",
		"..owwwwcooCowwo.",
		".owwwwcCoCoCwwwo",
		"owwwwcCoCoKCcwwo",
		"owwwwcoCoKKCcwwo",
		".owwwoCoKKCcwwo.",
		"..owoCowCCcwwo..",
		"...oCooowwwoo...",
		"..oCo..oooo.....",
		".oCo............",
		"oCo.............",
		"oo..............",
	],
	{ palettes: ILLUSION_ICONS },
);
