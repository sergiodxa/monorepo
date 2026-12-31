/**
 * The icon of the potion that gives stamina back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { bottle, POTION_COLORS } from "../bottle";

/** The stamina potion, in a square bottle with a bolt on it. */
export const STAMINA_POTION_ICON = Bitmap.parse(
	[
		".....oooooo.....",
		".....okkkko.....",
		".....oKKKKo.....",
		"...oooooooooo...",
		"..ogwggggggGGo..",
		"..ogwaaaaaaAGo..",
		"..ogwaaallaAGo..",
		"..ogwaallaaAGo..",
		"..ogwallllaAGo..",
		"..ogwaallaaAGo..",
		"..ogwallaaaAGo..",
		"..ogwaaaaaaAGo..",
		"..ogaaaaaaAAGo..",
		"..oGAAAAAAAAGo..",
		"...oooooooooo...",
		"................",
	],
	{ palettes: { default: bottle(POTION_COLORS.stamina, "#fffbd8") } },
);
