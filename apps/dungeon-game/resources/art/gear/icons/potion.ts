/**
 * The icon of the potion that heals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { bottle, POTION_COLORS } from "../bottle";

/** The healing potion, in a round flask. */
export const POTION_ICON = Bitmap.parse(
	[
		"......oooo......",
		".....okkkko.....",
		".....oKKKKo.....",
		"....oggggggo....",
		".....ogwggo.....",
		".....ogwggo.....",
		"....ogwggggo....",
		"...ogwgggggGo...",
		"..ogwggggggGGo..",
		"..owaaaaaaaaGo..",
		".ogwalaaalaaAGo.",
		".ogwaaaaaaaaAGo.",
		".oglaaalaaaAAGo.",
		"..ogaaaaaaAAGo..",
		"...ooAAAAAAoo...",
		".....oooooo.....",
	],
	{ palettes: { default: bottle(POTION_COLORS.potion, "#ffc0b0") } },
);
