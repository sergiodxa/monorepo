/**
 * The Ancile, the bronze shield in the shape of an eight that fell from the sky: its two
 * inlays and the stone at its waist keep the blue of the sky it came from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, the same in a hand and in its icon. */
const COLORS = {
	o: "#301420",
	b: "#ffe4b0",
	y: "#d89048",
	a: "#a85c30",
	A: "#743820",
	s: "#58b8f0",
	S: "#2c70b8",
	w: "#ffffff",
};

/** The Ancile, narrow at the waist. */
export const ANCILE_SHIELD = Bitmap.parse(
	[
		"..oooooo..",
		".obbyyyAo.",
		".obySsyAo.",
		".obyyyyAo.",
		"..obwsAo..",
		"..obsSAo..",
		".obyyyyAo.",
		".obySsaAo.",
		".obyaaAAo.",
		"..oooooo..",
	],
	{ palettes: { default: COLORS } },
);

/** The Ancile, with a piece of sky in each half. */
export const ANCILE_SHIELD_ICON = Bitmap.parse(
	[
		"....oooooooo....",
		"..oobbbbbyyyoo..",
		".obbyyyyyyyyaAo.",
		".obyyaSSSSayyAo.",
		".obyaSsswsSayAo.",
		".obyyaSSSSayaAo.",
		"..obyyyyyyyaAo..",
		"...obyawsayAo...",
		"...obyassayAo...",
		"..obyyyyyyyaAo..",
		".obyyaSSSSayyAo.",
		".obyaSswssSayAo.",
		".obyyaSSSSayaAo.",
		".oayyyyyyyaaAAo.",
		"..ooAAAAAAAAoo..",
		"....oooooooo....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
