/**
 * The icon of the spell named earthquake, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EARTH_ICONS } from "./colors";

/** The icon of the spell named earthquake. */
export const EARTHQUAKE = Bitmap.parse(
	[
		"................",
		"...oo......oo...",
		"..oeeo.oo.oeeo..",
		"..orRooerooreRo.",
		"...oo.orRo.ooo..",
		".......oo.......",
		".oooooo..oooooo.",
		"oeeeeeoKKoeeeeeo",
		"oeerrroKKorrrrRo",
		"orrrroKKorrrrRRo",
		".ooooooKKoooooo.",
		"oeeeeroKKKoeerRo",
		"orrrrrroKKorrRRo",
		"oRRRRRoKKKoRRRRo",
		".oooooo.KK.oooo.",
		"................",
	],
	{ palettes: EARTH_ICONS },
);
