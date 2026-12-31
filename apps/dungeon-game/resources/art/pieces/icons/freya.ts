/**
 * The icon of the necklace of Freya, for the menus and for what lies on the floor.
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
		"light gold": "#ffe070",
		"dark gold": "#d09028",
		gold: "#ffc850",
		"deep gold": "#a86820",
		amber: "#ff9030",
		"dark amber": "#c04818",
		shine: "#fff4c0",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	y: "light gold",
	Y: "dark gold",
	a: "gold",
	A: "deep gold",
	r: "amber",
	R: "dark amber",
	w: "shine",
} as const;

/** A necklace of gold with a piece of amber. */
export const FREYA_ICON = Bitmap.parse(
	[
		"................",
		"..y..........Y..",
		"..y..........Y..",
		"..ya........aY..",
		"...ya......aY...",
		"...yra....arY...",
		"....yra..arY....",
		"....aryaayrA....",
		".....arwwrA.....",
		"......wrrR......",
		".....arRRrA.....",
		"......aAAA......",
		".......yY.......",
		".......wy.......",
		".......Y........",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
).outline("edge");
