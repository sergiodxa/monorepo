/**
 * The icon of the spell named living armor, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FORGE } from "../../forge/colors";

/** The colors of its branch with the ones only this icon has. */
const PALETTES = { default: { ...FORGE, K: "#241828" } };

/** The icon of the spell named living armor. */
export const LIVING_ARMOR = Bitmap.parse(
	[
		".......fr.......",
		"......rfr.......",
		"....oorrroo.....",
		"...osssffmmo....",
		"...osssffmmo....",
		"...oKKKKKKKo....",
		"...oKffKffKo....",
		"...ommmmmMMo....",
		"..ooommmmMooo...",
		".ossoooooooomo..",
		".ossmosffmommMo.",
		".ommoossffmoMMo.",
		"..oo.osmmmMooo..",
		".osmoorrrrroomo.",
		".ommo.omoMMo.Mo.",
		"..oo..ooooo.oo..",
	],
	{ palettes: PALETTES },
);
