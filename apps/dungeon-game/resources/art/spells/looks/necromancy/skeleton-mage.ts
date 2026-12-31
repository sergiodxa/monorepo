/**
 * The icon of the spell named skeleton mage, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { NECROMANCY_ICONS } from "./colors";

/** The icon of the spell named skeleton mage. */
export const SKELETON_MAGE = Bitmap.parse(
	[
		"................",
		"......oooo......",
		"....ooSSSSoo....",
		"...oSSSSSSSSo...",
		"..oSSSooooSSSo..",
		"..oSSobbbBoSSo..",
		".oSSobbbbbBoSSo.",
		".oSSosobbsooSSo.",
		".oSSobbbbbBoSSo.",
		"..oSSobbbBoSSo..",
		"..oSSoboBooSSo..",
		"...oSSoooSSSo...",
		".ooSSSSSSSSSSoo.",
		"oSSSoSSSSSSoSSSo",
		"oSSSSoSSSSoSSSSo",
		"oooooooooooooooo",
	],
	{ palettes: NECROMANCY_ICONS },
);
