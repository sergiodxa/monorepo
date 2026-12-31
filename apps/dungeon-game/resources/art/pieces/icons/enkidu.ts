/**
 * The icon of the fists of Enkidu, for the menus and for what lies on the floor.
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
		claw: "#fff8e8",
		"dark claw": "#c0b090",
		fur: "#c89060",
		"dark fur": "#94603c",
		"deep fur": "#583420",
		cord: "#58a048",
		"dark cord": "#305c34",
		skin: "#f8c898",
		"dark skin": "#d08858",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	w: "claw",
	d: "dark claw",
	n: "fur",
	m: "dark fur",
	M: "deep fur",
	g: "cord",
	G: "dark cord",
	s: "skin",
	S: "dark skin",
} as const;

/** A paw of fur over a hand, with its claws out. */
export const ENKIDU_ICON = Bitmap.parse(
	[
		"................",
		"................",
		"...w..w..w......",
		"...wd.wd.wd.....",
		"..nnnnnnnnm.s...",
		"..nmnmnmnmMsss..",
		"..mnmnmnmnMssS..",
		"..nmnmnmnmMsSS..",
		"...mnmnmnmMSS...",
		"...gggggggG.....",
		"...nmnmnmnM.....",
		"...mnmnmnmM.....",
		"..nmnmnmnmnM....",
		"..m.m.m.m.mM....",
		"................",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
).outline("edge");
