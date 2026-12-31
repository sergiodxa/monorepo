/**
 * The icon of the spell named skeleton archer, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { NECROMANCY_ICONS } from "./colors";

/** The icon of the spell named skeleton archer. */
export const SKELETON_ARCHER = Bitmap.parse(
	[
		"....oooo........",
		"...obbbKoo......",
		"....oooobKo.....",
		"......woobKo....",
		"......w.oobKo...",
		".....w...obKo...",
		"oo.oow....obKoo.",
		"oSSoSooooooKKowo",
		".owwwwwwwwwwwwww",
		"oSSoSooooooKKowo",
		"oo.oow....obKoo.",
		".....w...obKo...",
		"......w.oobKo...",
		"......woobKo....",
		"....oooobKo.....",
		"....obbKoo......",
	],
	{ palettes: NECROMANCY_ICONS },
);
