/**
 * The icon of the spell named magnet, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_ICONS } from "./colors";

/** The icon of the spell named magnet. */
export const MAGNET = Bitmap.parse(
	[
		".....oooooo.....",
		"...oorrrrrroo...",
		"..orwwrrrrrrRo..",
		".orwrrrrrrrrRRo.",
		".orwrrooooRRRRo.",
		"orwrro....orRRRo",
		"orrrRo....orRRRo",
		"orrrRo....orRRRo",
		"orrrRo....orRRRo",
		"oooooo....oooooo",
		"oswsmo....oswsmo",
		"osssmo....osssmo",
		"oooooo....oooooo",
		".y..y..yy..y..y.",
		"...y..y..y...y..",
		".......yy.......",
	],
	{ palettes: METAL_ICONS },
);
