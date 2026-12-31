/**
 * The icon of the spell named ray of light, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHT_ICONS } from "./colors";

/** The icon of the spell named ray of light. */
export const RAY_OF_LIGHT = Bitmap.parse(
	[
		".............ooo",
		"............owwo",
		"...........owwo.",
		"......oo..owwo..",
		"......oYoowwo...",
		".......oywwoo...",
		".....ooywwwyYo..",
		"......owwwyoo...",
		".....owwwyYo....",
		"....owwooYo.....",
		"...owwo..oo.....",
		"..owwo..........",
		".oywo...........",
		"oyyo............",
		"oYo.............",
		".o..............",
	],
	{ palettes: LIGHT_ICONS },
);
