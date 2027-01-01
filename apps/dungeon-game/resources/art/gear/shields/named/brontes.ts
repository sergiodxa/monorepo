/**
 * The eye of Brontes, which resists lightning: a round shield the color of a storm with the single eye of
 * the cyclops, and sparks that jump from its edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors both drawings share, with the outline of the shield in a hand. */
const COLORS = {
	o: "#1c1440",
	y: "#ffe848",
	d: "#4848a8",
	w: "#ffffff",
	i: "#f09018",
	k: "#180c28",
};

/** The eye as the character holds it, from the front. */
export const BRONTES_SHIELD = Bitmap.parse(
	[
		"y..oooo..y",
		".yoyyyyoy.",
		".oyddddyo.",
		"oydwwwwdyo",
		"oywwiiwwyo",
		"oywwkkwwyo",
		"oydwwwwdyo",
		".oyddddyo.",
		".yoyyyyoy.",
		"y..oooo..y",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the eye, open wide between four sparks. */
export const BRONTES_SHIELD_ICON = Bitmap.parse(
	[
		"yy...oooooo...yy",
		"oyyoodyyyydooyyo",
		".oyoyyddddyyoyo.",
		"..oyddddddddyo..",
		".oyddddddddddyo.",
		".oydddwwwwdddyo.",
		"oyddwwwiiwwwddyo",
		"oydwwwikkiwwwdyo",
		"oydwwwikwiwwwdyo",
		"oyddwwwiiwwwddyo",
		".oydddwwwwdddyo.",
		".oyddddddddddyo.",
		"..oyddddddddyo..",
		".oyoyyddddyyoyo.",
		"oyyoodyyyydooyyo",
		"yy...oooooo...yy",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
