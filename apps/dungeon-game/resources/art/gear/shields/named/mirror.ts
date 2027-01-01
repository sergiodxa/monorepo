/**
 * The Mirror of Perseus, a disc of silver polished until it reflects: four snakes chase
 * each other around its rim, and a band of light crosses the glass.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, the same in a hand and in its icon. */
const COLORS = {
	o: "#1a2034",
	b: "#dce8f4",
	w: "#ffffff",
	a: "#a8bcd4",
	c: "#6c80a0",
	g: "#58c070",
	G: "#2c7c50",
	y: "#ffe058",
};

/** The Mirror of Perseus, with a snake on each side. */
export const MIRROR_SHIELD = Bitmap.parse(
	[
		".o.oooo.o.",
		"ogobbGgogo",
		".oGbwbaGo.",
		"ogbwbabaao",
		"oGwbabaaco",
		"owbabaacGo",
		"obabaaccgo",
		".oGaaccGo.",
		"ogogGccogo",
		".o.oooo.o.",
	],
	{ palettes: { default: COLORS } },
);

/** The Mirror of Perseus, with the eyes of its snakes open. */
export const MIRROR_SHIELD_ICON = Bitmap.parse(
	[
		"............oo..",
		".oo..oooooooygo.",
		"oggoobgGgGgoggo.",
		"oyggbbwwbbaGgo..",
		".ooGbwwbbaabao..",
		".ogbwwbbaabaaao.",
		".oGwwbbaabaaago.",
		".ogwbbaabaaacGo.",
		".oGbbaabaaaccgo.",
		".ogbaabaaacccGo.",
		".obaabaaaccccgo.",
		"..oabaaaccccGoo.",
		"..ogGaacccccggyo",
		".oggogGgGgcooggo",
		".ogyooooooo..oo.",
		"..oo............",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
