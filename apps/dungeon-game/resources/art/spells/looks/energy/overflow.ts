/**
 * The icon of the spell named overflow, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ENERGY_ICONS } from "./colors";

/** The icon of the spell named overflow. */
export const OVERFLOW = Bitmap.parse(
	[
		".......oo.......",
		"..oo..owwo..oo..",
		".oiio.owwo.oiio.",
		".oeiioowwooiieo.",
		"..oeiiwwwwiieo..",
		".oooowwwwwwoooo.",
		"oeewwwwwwwwwweEo",
		"oEoooooooooooVEo",
		"oioeeieeeeEEEoio",
		"owoeiieeeEEEVowo",
		"oco.oeieeEEVo.co",
		".o...oeeEEVo..o.",
		"......ooooo.....",
		"......oeEVo.....",
		".....oeeEEVo....",
		".....ooooooo....",
	],
	{ palettes: ENERGY_ICONS },
);
