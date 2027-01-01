/**
 * The Targe of Chiron, a round of wood edged in leather: it bears the print of a hoof, and
 * the leaves the centaur heals with grow as a wreath around its rim.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, the same in a hand and in its icon. */
const COLORS = {
	o: "#201418",
	l: "#c88850",
	L: "#704028",
	k: "#a06c3c",
	K: "#6c4026",
	s: "#fff0d0",
	S: "#c8b090",
	g: "#78d050",
	G: "#308048",
};

/** The Targe of Chiron, with the print of a hoof. */
export const CHIRON_SHIELD = Bitmap.parse(
	[
		"..oo..oo..",
		".oggGGggo.",
		"oggksSkGGo",
		"oGksKKSKgo",
		".oksKKSKo.",
		"ogksKKSKgo",
		"oGssKKSSGo",
		"ogGkKKKGgo",
		".oGggGggo.",
		"..oo..oo..",
	],
	{ palettes: { default: COLORS } },
);

/** The Targe of Chiron, with every leaf of its wreath. */
export const CHIRON_SHIELD_ICON = Bitmap.parse(
	[
		"....ooo..ooo....",
		"..oogGgoogGgoo..",
		".ogGggLllLggGgo.",
		".oGgLkkkkkkLgGo.",
		"ogglkkssSSkKlggo",
		"oGglkssKKsSKlgGo",
		".oLlksKKKKSKlLo.",
		"ogglksKKKKSKlggo",
		"oGglksKKKKSKlgGo",
		".oglkssKKsSKLgo.",
		".oGgLkkKKkKLgGo.",
		"ogggGLKKKKLGgggo",
		".ogGggLLLLggGgo.",
		"..ooGggGGggGoo..",
		"....ogGooGgo....",
		".....oo..oo.....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
