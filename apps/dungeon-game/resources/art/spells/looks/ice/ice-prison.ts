/**
 * The icon of the spell named ice prison, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ICE_ICONS } from "./colors";

/** The icon of the spell named ice prison. */
export const ICE_PRISON = Bitmap.parse(
	[
		".......oo.......",
		"......owio......",
		".....owwijo.....",
		".oo.owwwijjo.oo.",
		"owjoowwwijjooiJo",
		"owjowwoijojJoiJo",
		"owjowooooooJoiJo",
		"owjowowoowoJoiJo",
		"owjowooooooJoiJo",
		"owjoiioooojJoiJo",
		"owjoiioooojJoiJo",
		"owjoiooooooJoiJo",
		"owjoiiojjojJoiJo",
		"oijojjjjjjJJojJo",
		".oo.oJJJJJJo.oo.",
		".....oooooo.....",
	],
	{ palettes: ICE_ICONS },
);
