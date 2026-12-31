/**
 * The icon of the spell named needle, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { THREAD_ICONS } from "./colors";

/** The icon of the spell named needle. */
export const NEEDLE = Bitmap.parse(
	[
		".............ooo",
		"............oywo",
		"...........oywyo",
		"..........oywyo.",
		".........oywyo..",
		"........oywyo...",
		".......oywyo....",
		"..oooooywYo.....",
		".owiioyoyYo.....",
		"owioooYoYo......",
		"oio..ooYo.......",
		"oioo.oooo.......",
		".owwoowio.......",
		"..ooiwooio......",
		"....ooooio......",
		".......oo.......",
	],
	{ palettes: THREAD_ICONS },
);
