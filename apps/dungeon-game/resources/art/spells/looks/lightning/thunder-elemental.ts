/**
 * The icon of the spell named thunder elemental, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHTNING_ICONS } from "./colors";

/** The icon of the spell named thunder elemental. */
export const THUNDER_ELEMENTAL = Bitmap.parse(
	[
		"..o....oo....o..",
		".oyo..oyo...oyo.",
		"..oyo.oyyo.oyo..",
		"...oyooyyooyo...",
		"....oyyyyyyo....",
		"....oywwwwyo....",
		"oo..oyowwoyo..oo",
		"oyo.oyywwyYo.oyo",
		".oyoooyyyYoooyo.",
		"..oyyooyyoooyo..",
		"...ooovyyvvoo...",
		"......ovyyo.....",
		"......oyyo......",
		".....oyyo.......",
		"......oyo.......",
		".......oo.......",
	],
	{ palettes: LIGHTNING_ICONS },
);
