/**
 * The icon of the spell named runic circle, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { RUNE_ICONS } from "./colors";

/** The icon of the spell named runic circle. */
export const RUNIC_CIRCLE = Bitmap.parse(
	[
		".....oooooo.....",
		"...ooiibbiioo...",
		"..oibooooooBbo..",
		".oibo......oBbo.",
		".obo..owwo..obo.",
		"oio...owwo...obo",
		"obo..oobboo..oBo",
		"obo.oibbbBBo.oBo",
		"oio.oobbBBoo.oBo",
		"obo...obBo...obo",
		"obo...oBBo...oBo",
		".obo..oooo..oBo.",
		".obbo......oBBo.",
		"..obBooooooBBo..",
		"...oobbBBBBoo...",
		".....oooooo.....",
	],
	{ palettes: RUNE_ICONS },
);
