/**
 * The icon of the spell named fireball, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FIRE_ICONS } from "./colors";

/** The icon of the spell named fireball. */
export const FIREBALL = Bitmap.parse(
	[
		"................",
		"..........ooo...",
		".....ooooorrRo..",
		"...oorrrrrrrRRo.",
		"..orrrffffrrrRo.",
		"oorrffffffffrrRo",
		"RRrrfffwwwfffrRo",
		"oorrffwwwwwffrRo",
		"RRrrffwwwwwffrRo",
		"oorrffwwwwwffrRo",
		"..orrffwwwffrRo.",
		".oRRrrffffrrRRo.",
		"..ooRRrrrrrRRo..",
		"....ooRRRRRoo...",
		"......ooooo.....",
		"................",
	],
	{ palettes: FIRE_ICONS },
);
