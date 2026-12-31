/**
 * The icon of the spell named chains, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_ICONS } from "./colors";

/** The icon of the spell named chains. */
export const CHAINS = Bitmap.parse(
	[
		"..........ooooo.",
		".........osssmmo",
		"........osmooomo",
		"........omo..ooo",
		"......oooMo.....",
		".....osmsomooo..",
		"....osmooomosmo.",
		"....omoosmoo.oo.",
		"....omosmoo.....",
		".oooosmmo.......",
		"osmsoomo........",
		"smoomoo.........",
		"moosmo..........",
		"mosmoo..........",
		"mmoo............",
		"oo..............",
	],
	{ palettes: METAL_ICONS },
);
