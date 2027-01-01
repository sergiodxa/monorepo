/**
 * The Moon of the Lake, in a hand and as an icon: a crescent of pale silver that holds the
 * blue water of the lake between its horns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, with the outline it has in a hand. */
const COLORS = {
	o: "#1d1636",
	w: "#ffffff",
	s: "#c8d4ec",
	S: "#8494bc",
	c: "#80e0ff",
	b: "#3088e0",
	B: "#2058b0",
};

/** The Moon of the Lake as the character holds it, from the front. */
export const LAKE_SHIELD = Bitmap.parse(
	[
		"...oooo...",
		".oowwsso..",
		".owssoo...",
		"owsso.....",
		"owsoooo.oo",
		"owsobcooco",
		"owssobbcbo",
		"oSsssoobSo",
		".oSsssSSo.",
		"..oooooo..",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the Moon of the Lake: a crescent of silver over water. */
export const LAKE_SHIELD_ICON = Bitmap.parse(
	[
		".....oooooo.....",
		"...oowwwwssoo...",
		"..owwwssoooo....",
		".owwssoo........",
		".owsso..........",
		"owwsso..........",
		"owssso..........",
		"owsssoooo..oooo.",
		"owssssoccooccwo.",
		"owssssobbccbbco.",
		".owssssobbbbbbo.",
		".oswssssoobbBSo.",
		"..oSssssssssSSo.",
		"...oSssssssSSo..",
		"....ooSSSSoo....",
		"......oooo......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
