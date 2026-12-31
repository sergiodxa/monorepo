/**
 * The icon of the potion that gives mana back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { bottle, POTION_COLORS } from "../bottle";

/** The mana potion, in a flask as wide at its foot as it is narrow above. */
export const MANA_POTION_ICON = Bitmap.parse(
	[
		"......oooo......",
		".....okkkko.....",
		".....oKKKKo.....",
		"....oggggggo....",
		".....ogwggo.....",
		".....ogwggo.....",
		".....ogwggo.....",
		"....ogwgggGo....",
		"....ogwgggGo....",
		"...ogwaaaaAGo...",
		"...ogwalaaAGo...",
		"..ogwaaaalaAGo..",
		".ogwalaaaaaAAGo.",
		".ogaaaaalaaAAGo.",
		"..oGAAAAAAAAGo..",
		"...oooooooooo...",
	],
	{ palettes: { default: bottle(POTION_COLORS.mana, "#c8f0ff") } },
);
