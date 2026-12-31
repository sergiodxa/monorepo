/**
 * The icon of the spell named marble warrior, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PROTECTION } from "../../protection/colors";

/** The colors of its branch with the ones only this icon has. */
const PALETTES = { default: { ...PROTECTION, G: "#4c70c0" } };

/** The icon of the spell named marble warrior. */
export const MARBLE_WARRIOR = Bitmap.parse(
	[
		".....ooo........",
		"....oGGGoo...oo.",
		"...oGooosGo.oyyo",
		"..oGossssmo.oyYo",
		"..oGosYYYYo..oB.",
		"..oGosKKKKo..oB.",
		"..oGosyKyKo..oB.",
		"...oosmKKmo..oB.",
		"...oosmKmoo..oB.",
		"..oooooooosmooB.",
		".oyyyyyosssmmoB.",
		"oyYBBBYBossmmoB.",
		"oyBwBwBBossmo.o.",
		"oyBBwBBBosmmo...",
		"oYYBBBYBosomo...",
		".oYBBBBo.oo.o...",
	],
	{ palettes: PALETTES },
);
