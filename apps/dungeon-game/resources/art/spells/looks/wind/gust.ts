/**
 * The icon of the spell named gust, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WIND_ICONS } from "./colors";

/** The icon of the spell named gust. */
export const GUST = Bitmap.parse(
	[
		"................",
		"......ooooo.....",
		"....oowwwwjoo...",
		"...ojiiiwwwwjo..",
		"....ooooojwwwjo.",
		".........oojwwjo",
		".oooooooo..ojwwo",
		"owwwwwwwwo..owwo",
		".oooooooo..ojwwo",
		".........oojwwjo",
		"....ooooojwwwjo.",
		"...ojiiiwwwwjo..",
		"....oowwwwjoo...",
		"......ooooo.....",
		"................",
		"................",
	],
	{ palettes: WIND_ICONS },
);
