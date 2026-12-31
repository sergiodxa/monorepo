/**
 * The icon of the spell named mist, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { DARKNESS_ICONS } from "./colors";

/** The icon of the spell named mist. */
export const MIST = Bitmap.parse(
	[
		"................",
		".....oooo.......",
		"...oowwppoo.....",
		"..owppppPPPoo...",
		".oppPPPPPPPPPo..",
		".ooooooooooooo..",
		"...ooooooooooooo",
		"..oppppppPPPPPVo",
		".oppPPPPnPPPVVVo",
		"..ooooooooooooo.",
		"ooooooooooooo...",
		"oppppPPPPPPVVo..",
		"oPPnPPPPPVVVVo..",
		".oooooooooooo...",
		"....onoo..on....",
		".....o.....o....",
	],
	{ palettes: DARKNESS_ICONS },
);
