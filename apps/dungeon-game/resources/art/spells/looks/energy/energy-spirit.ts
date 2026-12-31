/**
 * The icon of the spell named energy spirit, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ENERGY_ICONS } from "./colors";

/** The icon of the spell named energy spirit. */
export const ENERGY_SPIRIT = Bitmap.parse(
	[
		".....oooooo.....",
		"....oeiiieEo....",
		"...oeiwwwieEo...",
		".o.oiwoowooEo.o.",
		"ocooiwccwccEooco",
		".o.oiwoowooEo.o.",
		"...oeiwwwieEo...",
		"....ooeiieoo....",
		"..oo.oeieEo.oo..",
		".oieooiwieooeio.",
		".oeeo.oeeEo.eeo.",
		"..oo..oeEo..oo..",
		".......oeo......",
		"......oeEo......",
		".....oEEo.......",
		"......oo........",
	],
	{ palettes: ENERGY_ICONS },
);
