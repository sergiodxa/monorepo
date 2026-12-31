/**
 * The icon of the spell named shadow, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { DARKNESS_ICONS } from "./colors";

/** The icon of the spell named shadow. */
export const SHADOW = Bitmap.parse(
	[
		"o..............o",
		"Po............oP",
		"oPo..........oPo",
		".oPPooooooooPPo.",
		"..oPPPVVVVPPPo..",
		"..oPPVVVVVVVVo..",
		".oPPVVVVVVVVVKo.",
		".oPVpwVVVVwpVKo.",
		".oPVVpwVVwpVVKo.",
		".oVVVVVVVVVVKKo.",
		"..oVVVVVVVVKKo..",
		"..oKVVVVVVKKKo..",
		"...oKKoKKoKKo...",
		"...oKo.oKo.oKo..",
		"....o...oo...o..",
		"................",
	],
	{ palettes: DARKNESS_ICONS },
);
