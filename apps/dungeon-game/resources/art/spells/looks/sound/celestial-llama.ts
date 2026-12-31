/**
 * The icon of the spell named celestial llama, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SOUND_ICONS } from "./colors";

/** The icon of the spell named celestial llama. */
export const CELESTIAL_LLAMA = Bitmap.parse(
	[
		"..oo..oo........",
		".onNoonNo.......",
		".onNnnnNo.......",
		".onnnwnno.......",
		"ooiiowonoo......",
		"oiiinnnnno......",
		"oTiinynnno......",
		".oooonnnnNo.....",
		"....onwnnNooooo.",
		"....onnnnnnnnnNo",
		"....onnynnwnnnNo",
		"....onnnnnnnynNo",
		"....oNnwnnnnnNNo",
		"....oNNoooooNNNo",
		"....onNo...onNo.",
		"....oyYo...oyYo.",
	],
	{ palettes: SOUND_ICONS },
);
