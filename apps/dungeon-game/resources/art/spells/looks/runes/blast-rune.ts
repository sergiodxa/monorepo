/**
 * The icon of the spell named blast rune, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { RUNE_ICONS } from "./colors";

/** The icon of the spell named blast rune. */
export const BLAST_RUNE = Bitmap.parse(
	[
		"......oooo......",
		"...ooosssSooo...",
		"..ossssssssSSo..",
		".ossssssssssSSo.",
		".osssowssssSSSo.",
		"osssSowowsssSSSo",
		"ossssowoowssSSSo",
		"ossssowssowsSSKo",
		"ossssowssowSSSKo",
		"osssSowoowSSSSKo",
		"osssSowowSSSSKKo",
		".ossSowSSSSSSKo.",
		".osSSowSSSSSKKo.",
		"..oSSSSSSSKKKo..",
		"...oooSKKKooo...",
		"......oooo......",
	],
	{ palettes: RUNE_ICONS },
);
