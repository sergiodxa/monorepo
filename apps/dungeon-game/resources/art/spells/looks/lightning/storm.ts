/**
 * The icon of the spell named storm, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHTNING_ICONS } from "./colors";

/** The icon of the spell named storm. */
export const STORM = Bitmap.parse(
	[
		"................",
		".....oooo.......",
		"...oocccco.oo...",
		"..occcccccocco..",
		".oocccccccccCCo.",
		"occcccccccccCCCo",
		"occcccCCcccCCCCo",
		"oCCCCCCCCCCCCCCo",
		".oooooyyyyoooooo",
		".....oyyyo..oyo.",
		"..oo.oyyyyo.oyo.",
		".oyo.oooyyo..o..",
		".oyo...oyo......",
		"..o....oyo......",
		"......oyo.......",
		"......oo........",
	],
	{ palettes: LIGHTNING_ICONS },
);
