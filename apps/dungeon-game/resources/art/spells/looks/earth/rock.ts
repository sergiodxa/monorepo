/**
 * The icon of the spell named rock, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EARTH_ICONS } from "./colors";

/** The icon of the spell named rock. */
export const ROCK = Bitmap.parse(
	[
		"................",
		".....ooooo......",
		"....oweeeroo....",
		"...owweeerrRo...",
		"..oweeeeorrRRo..",
		".oweeeeorrrrRRo.",
		".oweeerorrrrRRo.",
		"oweeerrrorrRRRKo",
		"oeeerrrrrorRRRKo",
		"oeerrrrrorRRRKKo",
		"oerrroorrRRRRKKo",
		".orrrrrorRRRKKo.",
		".oorRRRRRRRKKKo.",
		"...oooRRRKKooo..",
		"......ooooo.....",
		"................",
	],
	{ palettes: EARTH_ICONS },
);
