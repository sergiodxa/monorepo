/**
 * The icon of the spell named binding rune, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { RUNE_ICONS } from "./colors";

/** The icon of the spell named binding rune. */
export const BINDING_RUNE = Bitmap.parse(
	[
		"ooo....oo....ooo",
		"oibo.oosSoo.oibo",
		"oboboossSSooboBo",
		".oboossowSSoobo.",
		"..ooSssowSSSoo..",
		"..osSssowSSSSo..",
		".ossowsowSSSSSo.",
		".osssowowSSSSSo.",
		".ossSsoowwSSSKo.",
		".osSSSsowowSSKo.",
		"..oSSSsowSowKo..",
		"..ooSSSowSSKoo..",
		".oboSSSowSKoobo.",
		"oibooSSSSKoooibo",
		"oBbo.ooSKoo.oBbo",
		"ooo....oo....ooo",
	],
	{ palettes: RUNE_ICONS },
);
