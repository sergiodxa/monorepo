/**
 * The icon of the spell named confusion, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ILLUSION_ICONS } from "./colors";

/** The icon of the spell named confusion. */
export const CONFUSION = Bitmap.parse(
	[
		".....oooooo.....",
		"...ooppppppoo...",
		"..oppPoooopppo..",
		".oppoo....oopPo.",
		".opo..oooo..oPo.",
		"opPo.oppppo.oPPo",
		"opo.opPooPPo.oPo",
		"opo.opo.owPo.oPo",
		"opo.oPo.ooo.oPPo",
		"opo.oPPo...oPPo.",
		"opPo.oPPoooPPo..",
		".opo..oPPPPPo...",
		".oppo..ooooo..o.",
		"..oppoo.....ooPo",
		"...oopPPooooPPo.",
		".....ooPPPPPoo..",
	],
	{ palettes: ILLUSION_ICONS },
);
