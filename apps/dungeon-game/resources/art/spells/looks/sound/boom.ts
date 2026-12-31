/**
 * The icon of the spell named boom, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SOUND_ICONS } from "./colors";

/** The icon of the spell named boom. */
export const BOOM = Bitmap.parse(
	[
		"......oooo......",
		"...ooottttooo...",
		"..ottToooottTo..",
		".otTo......otTo.",
		".oTo..oyyo..oTo.",
		".oo.oyyooYYo.oo.",
		"oto.oyo..oYo.oto",
		"oto.oo.ww.oo.oTo",
		"oto.oo.ww.oo.oTo",
		"oto.oyo..oYo.oTo",
		".oo.oyYooYYo.oo.",
		".oto..oYYo..oTo.",
		".ottoo....ooTTo.",
		"..otttooooTTTo..",
		"...ooottTTooo...",
		"......oooo......",
	],
	{ palettes: SOUND_ICONS },
);
