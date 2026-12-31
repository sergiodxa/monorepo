/**
 * The icon of the boots of Puss in Boots, for the menus and for what lies on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The colors of the icon. */
const PALETTES = {
	default: {
		edge: EDGE,
		cuff: "#fff4dc",
		"dark cuff": "#c8b090",
		leather: "#d84038",
		"dark leather": "#8c2430",
		gold: "#ffd048",
		sole: "#503028",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	w: "cuff",
	W: "dark cuff",
	r: "leather",
	R: "dark leather",
	y: "gold",
	k: "sole",
} as const;

/** Two red boots with their cuffs turned over. */
export const PUSS_ICON = Bitmap.parse(
	[
		"................",
		"..wwww...wwww...",
		".wwwwWW.wwwwWW..",
		"..rrrR...rrrR...",
		"..rrrR...rrrR...",
		"..rrrR...rrrR...",
		"..ryyR...ryyR...",
		"..rrrR...rrrR...",
		"..rrrRR..rrrRR..",
		"..rrrrrR.rrrrrR.",
		".yrrrrrRyrrrrrR.",
		"..kkkkkk.kkkkkk.",
		"..k......k......",
		"................",
		"................",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
).outline("edge");
