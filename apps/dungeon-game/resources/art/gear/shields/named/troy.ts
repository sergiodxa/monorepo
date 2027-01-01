/**
 * The fragment of Troy, which resists earth: a piece of the wall of the city, broken on every side, with a
 * strap of leather to carry it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors both drawings share, with the outline of the shield in a hand. */
const COLORS = {
	o: "#2c1c18",
	s: "#f0d8a0",
	b: "#c89c60",
	d: "#80583c",
	l: "#a03828",
	m: "#ffd048",
};

/** The fragment as the character holds it, from the front. */
export const TROY_SHIELD = Bitmap.parse(
	[
		"..ooo.ooo.",
		".ossooosbo",
		"ollsbdsbbo",
		"olllddddo.",
		"osblllsbo.",
		"osbdlmlsbo",
		"oddddlllbo",
		".osbdsbllo",
		".obboobbo.",
		"..oo..oo..",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the fragment, with its courses of stone and the buckle of its strap. */
export const TROY_SHIELD_ICON = Bitmap.parse(
	[
		"...oooo....ooo..",
		"..osssbo..ossbo.",
		".ollssbdoossbbo.",
		"ollllsbdssbbbbo.",
		"osllllddddddddo.",
		"osblllldsssbdso.",
		"oddddllllssbdbbo",
		"osssbdllmmdddddo",
		"osbbbdsmmllsssbo",
		".oddddddllllbbbo",
		".ossbdsssllllbbo",
		"osbbbdsbbbllllbo",
		"obbbodbbbbdlllo.",
		".ooo.oddoodbllo.",
		"......oo..obbo..",
		"...........oo...",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
