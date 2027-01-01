/**
 * Ochain: the bronze shield that screams, with its mouth open and four points of gold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors it has both in a hand and in its icon. */
const COLORS = {
	b: "#f4cf8c",
	a: "#c98a44",
	A: "#8a5426",
	y: "#ffdc50",
	K: "#5c3018",
	d: "#2a0f1c",
	r: "#c8485c",
};

/** The shield as the character holds it, from the front, with the outline of everything held in a hand. */
export const OCHAIN_SHIELD = Bitmap.parse(
	[
		"....oo....",
		"...oyyo...",
		"..obbaao..",
		".obaKKaAo.",
		"oybKddKAyo",
		"oyaKrrKAyo",
		".oaaKKaAo.",
		"..oaaAAo..",
		"...oyyo...",
		"....oo....",
	],
	{ palettes: { default: { ...COLORS, o: "#1d1626" } } },
);

/** The icon of the shield. */
export const OCHAIN_SHIELD_ICON = Bitmap.parse(
	[
		".......oo.......",
		"......oyyo......",
		".....oyyyyo.....",
		"...oobbaaaaoo...",
		"..obbaaaaaaaAo..",
		".oobaaKKKKaaAoo.",
		"oyobaKyddyKaAoyo",
		"oyybKddddddKAyyo",
		"oyyaKddrrddKAyyo",
		"oyoaKdrrrrdKAoyo",
		".ooaaKyrryKaAoo.",
		"..oaaaKKKKaAAo..",
		"...ooaaaaAAoo...",
		".....oyyyyo.....",
		"......oyyo......",
		".......oo.......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
