/**
 * The icon of the ring of Aladdin, for the menus and for what lies on the floor.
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
		smoke: "#a8e8ff",
		"dark smoke": "#5098e0",
		gem: "#48e098",
		"dark gem": "#208858",
		shine: "#e8fff0",
		gold: "#ffe070",
		"dark gold": "#e8a030",
		"deep gold": "#a06018",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	b: "smoke",
	B: "dark smoke",
	g: "gem",
	G: "dark gem",
	w: "shine",
	y: "gold",
	Y: "dark gold",
	K: "deep gold",
} as const;

/** A ring of gold with a green stone, and the smoke that comes out of it. */
export const ALADDIN_ICON = Bitmap.parse(
	[
		"................",
		".........bb.....",
		"..........bB....",
		"......b..bB.....",
		"......bbbB......",
		".....ggbGg......",
		".....gwggG......",
		"....yygGGyY.....",
		"...yy.yY..YY....",
		"..yy.......YK...",
		"..yy.......YK...",
		"..yy.......YK...",
		"...yy.....YK....",
		"....yyYYYKK.....",
		"................",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
).outline("edge");
