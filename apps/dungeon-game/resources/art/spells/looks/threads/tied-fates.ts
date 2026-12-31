/**
 * The icon of the spell named tied fates, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { THREAD_ICONS } from "./colors";

/** The icon of the spell named tied fates. */
export const TIED_FATES = Bitmap.parse(
	[
		"......oooo......",
		".....oywwyo.....",
		".....owyyYo.....",
		".....oyyYYo.....",
		"......oYYo......",
		".....oiooio.....",
		"....oio..oio....",
		"....oio..oio....",
		"...oio....oio...",
		"..oio......oio..",
		".ooiooooooooioo.",
		"oywwyoiiiiioywwy",
		"owyyYwooooowwyyY",
		"oyyYYoiiiiioyyYY",
		".oYYoooooooooYYo",
		"..oo........oo..",
	],
	{ palettes: THREAD_ICONS },
);
