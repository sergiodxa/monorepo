/**
 * The icon of the golden apple of Ladon, which hangs from the neck.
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
		cord: "#e0c890",
		stem: "#7c4c2c",
		leaf: "#88e060",
		"dark leaf": "#38883c",
		shine: "#fffce0",
		"light gold": "#ffe068",
		gold: "#f0a828",
		"dark gold": "#a86018",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	o: "edge",
	c: "cord",
	b: "stem",
	g: "leaf",
	G: "dark leaf",
	w: "shine",
	n: "light gold",
	m: "gold",
	M: "dark gold",
} as const;

/** An apple of gold with a leaf, on its cord. */
export const APPLE_ICON = Bitmap.parse(
	[
		"..o..........o..",
		".oco........oco.",
		"..oco......oco..",
		"...oco....oco...",
		"....ocooooco....",
		".....oobgGo.....",
		"....ooobgoo.....",
		"...onnnbmmmo....",
		"..onwwnnmmmMo...",
		"..onwnnmmmmMo...",
		"..onnnmmmmMMo...",
		"..onnmmmmmMMo...",
		"...onmmmmMMo....",
		"...oommmMMoo....",
		".....ooooo......",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
);
