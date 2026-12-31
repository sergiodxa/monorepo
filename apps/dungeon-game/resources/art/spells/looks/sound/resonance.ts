/**
 * The icon of the spell named resonance, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SOUND_ICONS } from "./colors";

/** The icon of the spell named resonance. */
export const RESONANCE = Bitmap.parse(
	[
		"......oooo......",
		".....oy..yo.....",
		"......oyYo......",
		"t....oyyyYo....t",
		".t..oywyyyYo..t.",
		"t.t.oywyyyYo.t.t",
		"t.t.oywyyyYo.t.t",
		"t.t.oyyyyyYo.t.t",
		"t.t.oyyyyyYo.t.t",
		".t.oyyyyyyyYo.t.",
		"t.oyyyyyyyyYYo.t",
		"..oYYYYYYYYYYo..",
		"...oooottooooo..",
		".....oottToo....",
		"......oTTo......",
		".......oo.......",
	],
	{ palettes: SOUND_ICONS },
);
