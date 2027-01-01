/**
 * The Wings of Stymphalus: two wings of bronze closed over whoever holds them, every feather with a sharp tip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors it has both in a hand and in its icon. */
const COLORS = {
	b: "#f0b070",
	a: "#c07038",
	A: "#74381c",
	y: "#ffe08c",
};

/** The shield as the character holds it, from the front, with the outline of everything held in a hand. */
export const STYMPHALUS_SHIELD = Bitmap.parse(
	[
		".oo....oo.",
		"obbo..obbo",
		"obabobbabo",
		"oabaoaabao",
		"oaAboabAao",
		"oaAaoaaAao",
		"oyAaoaaAyo",
		".ooyoayoo.",
		"..ooaaoo..",
		"...oyyo...",
	],
	{ palettes: { default: { ...COLORS, o: "#1d1626" } } },
);

/** The icon of the shield. */
export const STYMPHALUS_SHIELD_ICON = Bitmap.parse(
	[
		"..ooo......ooo..",
		".obbbo....obbbo.",
		"obbabboobobbabbo",
		"obabbabobbabbabo",
		"obbabbaobabbabbo",
		"oabbabaoaababbao",
		"oAaAbbaoaabbAaAo",
		"oaAaAaboabaAaAao",
		"oaAaAaAoaAaAaAao",
		"oyaAaAaoaaAaAayo",
		".ooyaAaoaaAayoo.",
		"...oaAaoaaAao...",
		"...ooyaoaayoo...",
		".....oaoaao.....",
		".....ooyyoo.....",
		".......oo.......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
