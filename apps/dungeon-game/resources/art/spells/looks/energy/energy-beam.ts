/**
 * The icon of the spell named energy beam, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ENERGY_ICONS } from "./colors";

/** The icon of the spell named energy beam. */
export const ENERGY_BEAM = Bitmap.parse(
	[
		".............o..",
		"............oco.",
		"..........ooeo..",
		".........oewEoo.",
		"........oewiEcco",
		".......oewwiEoo.",
		"......oewwiEo...",
		".oo..oewwiEo....",
		"occooewwiEo.....",
		".ooeewwiEo......",
		"..oewwiEo.......",
		".oeewiEooo......",
		"oeiwieEEEco.....",
		"oeeieEoooo......",
		".oeEEo..........",
		"..ooo...........",
	],
	{ palettes: ENERGY_ICONS },
);
