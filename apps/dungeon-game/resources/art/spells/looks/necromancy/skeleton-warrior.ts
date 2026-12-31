/**
 * The icon of the spell named skeleton warrior, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { NECROMANCY_ICONS } from "./colors";

/** The icon of the spell named skeleton warrior. */
export const SKELETON_WARRIOR = Bitmap.parse(
	[
		"............ooo.",
		"ooooooooooo.owBo",
		"obbbbbbbbBo.owBo",
		"obSSSSSSSBo.owBo",
		"obSSoooSSBo.owBo",
		"obSobbboSBo.owBo",
		"obobbbbboBo.owBo",
		"obosbbsboBo.owBo",
		"obobbbbboBo.owBo",
		"obSoboboSBo.owBo",
		"obSSoooSSBoooooo",
		".obSSSSSBooSSSSo",
		".obSSSSSBo.oooo.",
		"..obSSSBo...oKo.",
		"...obBBo....oKo.",
		"....ooo.....ooo.",
	],
	{ palettes: NECROMANCY_ICONS },
);
