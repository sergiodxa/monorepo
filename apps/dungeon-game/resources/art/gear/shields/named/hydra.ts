/**
 * The Scales of the Hydra: green scales that lie one over another, over two fangs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors it has both in a hand and in its icon. */
const COLORS = {
	l: "#b8f070",
	g: "#58b848",
	G: "#2c7c40",
	K: "#14442c",
	w: "#ffffff",
	W: "#c8ccb0",
};

/** The shield as the character holds it, from the front, with the outline of everything held in a hand. */
export const HYDRA_SHIELD = Bitmap.parse(
	[
		".oo.oo.oo.",
		"olgoKloGKo",
		"olgGKlgGKo",
		"oKGKlKGKlo",
		"oGKlgGKlgo",
		"oGKlgGKlgo",
		"oKlKGKlKGo",
		".owGKlgwo.",
		".owoooowo.",
		"..o....o..",
	],
	{ palettes: { default: { ...COLORS, o: "#1d1626" } } },
);

/** The icon of the shield. */
export const HYDRA_SHIELD_ICON = Bitmap.parse(
	[
		"..o.ooo.ooo.oo..",
		".oGolgGolgGolgo.",
		"ogGKlgGKlgGKlgGo",
		"oGKlKGKlKGKlKGKo",
		"oKlgGKlgGKlgGKlo",
		"oKlgGKlgGKlgGKlo",
		"olKGKlKGKlKGKlKo",
		"ogGKlgGKlgGKlgGo",
		".oGKlgGKlgGKlgo.",
		".oKlKGKlKGKlKGo.",
		"..ogGKlgGKlgGo..",
		"..owWKlgGKlwWo..",
		"..owWoooooowWo..",
		"...owo....owo...",
		"...owo....owo...",
		"....o......o....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
