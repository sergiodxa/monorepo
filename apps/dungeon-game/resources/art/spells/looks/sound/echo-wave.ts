/**
 * The icon of the spell named echo wave, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SOUND_ICONS } from "./colors";

/** The icon of the spell named echo wave. */
export const ECHO_WAVE = Bitmap.parse(
	[
		"ooo.............",
		"onNo............",
		"onNo.oo.........",
		"onNoowwo..oo....",
		"onNo.oitooyyo...",
		"onNo..otTooyYo..",
		"onNo..oitToYYo..",
		"onNooo.otTooyYo.",
		"onNooo.otTooyYo.",
		"onNo..oitToYYo..",
		"onNo..otTooyYo..",
		"onNo.oitooyyo...",
		"onNoowwo..oo....",
		"onNo.oo.........",
		"onNo............",
		"ooo.............",
	],
	{ palettes: SOUND_ICONS },
);
