/**
 * The icon of the headdress of Moctezuma, for the menus and for what lies on the floor.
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
		green: "#40c870",
		"dark green": "#1c7848",
		blue: "#3890e8",
		turquoise: "#40e0d0",
		red: "#e84850",
		"dark red": "#982840",
		gold: "#ffd850",
		"dark gold": "#c88820",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	g: "green",
	G: "dark green",
	b: "blue",
	t: "turquoise",
	r: "red",
	R: "dark red",
	y: "gold",
	Y: "dark gold",
} as const;

/** A fan of green feathers over a band of gold. */
export const MOCTEZUMA_ICON = Bitmap.parse(
	[
		"................",
		"....g..gg..g....",
		".g..gG.gg.Gg..g.",
		".gG.gGGggGGg.Gg.",
		"..gGGgGbbGgGGg..",
		".ggGgGbttbGgGgg.",
		"..GGgbttttbgGG..",
		".gggbtrrrrtbggg.",
		"..Ggbtryyrtbgg..",
		"...gtrryyrrtg...",
		"...ybyybbyyby...",
		"...yyyyyyyyyy...",
		"....rYYrrYYr....",
		"................",
		"................",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
).outline("edge");
