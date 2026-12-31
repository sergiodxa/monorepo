/**
 * The scepter, whose crystal has the same colors as that of a staff. It is drawn as a hand holds it, point up,
 * once for every metal: each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { CRYSTAL_PALETTES } from "./palettes";

/** A short rod with the same crystal, set in a crown of metal instead of a fork of wood, in iron as it is. */
export const SCEPTER = Bitmap.parse(
	[
		"...o...",
		"..oxo..",
		".oxyzo.",
		"oGxyzGo",
		"ogoyogo",
		".oggGo.",
		"..ogo..",
		"..oko..",
		"..oko..",
		"..oKo..",
		"..oGo..",
		"...o...",
	],
	{ palettes: CRYSTAL_PALETTES },
);
