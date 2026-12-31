/**
 * The icon of the root of Nidhogg.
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
		root: "#b07848",
		"dark root": "#64402c",
		poison: "#c060e0",
		"dark poison": "#6c2c98",
		shine: "#ffd8ff",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	o: "edge",
	b: "root",
	B: "dark root",
	p: "poison",
	P: "dark poison",
	w: "shine",
} as const;

/** A gnawed root with a drop of violet at its end. */
export const ROOT_ICON = Bitmap.parse(
	[
		"..........oooo..",
		".........opppPo.",
		"......oo.opwpPo.",
		".....obo.oppPPo.",
		".....oBboobPPo..",
		"......oBbbBoo...",
		".......obBo..oo.",
		"......obBoooobo.",
		".....obBobbbBo..",
		"....obBooooooo..",
		"...obBo.........",
		"..obBo..........",
		".obBoo..........",
		"obBobbo.........",
		"oBo.oBo.........",
		".o...o..........",
	],
	{ palettes: PALETTES, keys: KEYS },
);
