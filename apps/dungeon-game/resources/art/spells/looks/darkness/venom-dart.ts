/**
 * The icon of the spell named venom dart, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { DARKNESS_ICONS } from "./colors";

/** The icon of the spell named venom dart. */
export const VENOM_DART = Bitmap.parse(
	[
		".............ooo",
		"...........oonno",
		"..........onnnNo",
		".........onnnNo.",
		".........onnNNo.",
		"........opoNNo..",
		".......opVoo....",
		"......opVo......",
		".....opVo.......",
		"..ooopVo........",
		".oPPoVo.........",
		"oPPPVo..........",
		"oPPPPo..oo......",
		".ooPPo.onno.....",
		"...oPo.onNo.....",
		"....o...oo......",
	],
	{ palettes: DARKNESS_ICONS },
);
