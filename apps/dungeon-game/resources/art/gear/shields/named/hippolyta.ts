/**
 * The Pelta of Hippolyta: the light crescent of the Amazons, with its two horns up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors it has both in a hand and in its icon. */
const COLORS = {
	w: "#f4f0ff",
	W: "#a8a0cc",
	v: "#a860d8",
	V: "#6c389c",
	y: "#ffd850",
};

/** The shield as the character holds it, from the front, with the outline of everything held in a hand. */
export const HIPPOLYTA_SHIELD = Bitmap.parse(
	[
		"..........",
		".o......o.",
		"owo....owo",
		"owo....oWo",
		"ovwooooWVo",
		"ovvwwwWVVo",
		"owvvyyVVWo",
		"owwvvvVWWo",
		".owWWWWWo.",
		"..oooooo..",
	],
	{ palettes: { default: { ...COLORS, o: "#1d1626" } } },
);

/** The icon of the shield. */
export const HIPPOLYTA_SHIELD_ICON = Bitmap.parse(
	[
		"................",
		"................",
		"..o..........o..",
		".owo........owo.",
		"owwo........oWWo",
		"owwo........oWWo",
		"owwo........oWWo",
		"owwwo......oWWWo",
		"owvwwo....oWWVWo",
		"owvywwooooWWyVWo",
		"owvvvvwWWWVVVVWo",
		".owvvvvyyvVVVWo.",
		".owwvvvyyvVVWWo.",
		"..ooWWvvvvWWoo..",
		"....oWWWWWWo....",
		".....oooooo.....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
