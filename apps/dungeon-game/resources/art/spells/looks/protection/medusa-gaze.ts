/**
 * The icon of the spell named medusa gaze, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PROTECTION_ICONS } from "./colors";

/** The icon of the spell named medusa gaze. */
export const MEDUSA_GAZE = Bitmap.parse(
	[
		"..oo..oooo..oo..",
		".ovvoovvvvoovvo.",
		".oVvovVooVvovVo.",
		"oooVvVvVVvVvVooo",
		"ovvoVVsssssVovvo",
		"oVVvVsssssmmvVVo",
		".ooVssssssmmmoo.",
		"ovvoVVssssVVovvo",
		"oVVosvvssvvmoVVo",
		".ooosvKssKvmooo.",
		"...ossssssmmo...",
		"...ossssMsmmo...",
		"....osKKKKmo....",
		"....osswwmmo....",
		".....osssmo.....",
		"......oooo......",
	],
	{ palettes: PROTECTION_ICONS },
);
