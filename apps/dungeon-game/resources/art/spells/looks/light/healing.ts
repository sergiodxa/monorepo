/**
 * The icon of the spell named healing, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHT_ICONS } from "./colors";

/** The icon of the spell named healing. */
export const HEALING = Bitmap.parse(
	[
		".....oooooo.....",
		".....oywwyo.....",
		".....oywwyo.....",
		".....oywwYo.....",
		".....oywwYo.....",
		"ooooooywwYoooooo",
		"oyyyyyywwyyyyyYo",
		"owwwwwwwwwwwwwYo",
		"owwwwwwwwwwwwwYo",
		"oYYYYYywwyYYYYao",
		"ooooooywwYoooooo",
		".....oywwYo.....",
		".....oywwYo.....",
		".....oywwYo.....",
		".....oYYYao.....",
		".....oooooo.....",
	],
	{ palettes: LIGHT_ICONS },
);
