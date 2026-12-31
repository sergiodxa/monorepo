/**
 * The coin beside the coins the character carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAUSE_COLORS } from "./colors";

/** A coin lit from its upper left. */
export const COIN = Bitmap.parse(
	[
		"..........",
		"...oooo...",
		"..oywwyo..",
		".oywyyyao.",
		".oywyayao.",
		".oywyayao.",
		".oyyyayao.",
		"..oyaaao..",
		"...oooo...",
		"..........",
	],
	{ palettes: PAUSE_COLORS },
);
