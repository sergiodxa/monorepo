/**
 * The icon of the spell named nail, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_ICONS } from "./colors";

/** The icon of the spell named nail. */
export const NAIL = Bitmap.parse(
	[
		"..........oo....",
		".........oswo...",
		"........osswmo..",
		".......oosswmmo.",
		"........oosmmMMo",
		".......osmoMMMo.",
		"......osmMo.Mo..",
		".....osmMo.oo...",
		"....osmMo.......",
		"...osmMo....y...",
		"..osmMo..y......",
		"..omMo..........",
		".osMo..y........",
		".omo............",
		"osoy............",
		"oo..............",
	],
	{ palettes: METAL_ICONS },
);
