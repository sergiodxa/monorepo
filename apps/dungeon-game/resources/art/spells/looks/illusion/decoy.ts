/**
 * The icon of the spell named decoy, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ILLUSION_ICONS } from "./colors";

/** The icon of the spell named decoy. */
export const DECOY = Bitmap.parse(
	[
		"................",
		"....oooo........",
		"...oppPPo.......",
		"...opwPPo.oooo..",
		"...oPPPPoo.g..o.",
		"....oooo.o....o.",
		"..oopPPoo..gg.o.",
		".oppPPPPPo...oo.",
		".opoPPPoPo.oo..o",
		".opoPPPoPog.o..o",
		".oooPPPooo..o.oo",
		"...oPPPo.o..oo..",
		"...oPoPo..go.o..",
		"...oPoPo.o.o.o..",
		"..oPPoPPoo.oo.o.",
		"..ooooooooooooo.",
	],
	{ palettes: ILLUSION_ICONS },
);
