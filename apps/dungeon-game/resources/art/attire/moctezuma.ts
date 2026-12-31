/**
 * The headdress of Moctezuma as the character wears it: a fan of long green feathers behind a band of gold. It is
 * drawn with bitmaps of named colors, and handed over as the rows the character is put together from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { colorsOf, rowsOf } from "../bitmap";

import type { HeadAttire } from "./attire";

import { TALL } from "./attire";

/** The colors of the headdress. The edge and the shadow take theirs from whoever wears it. */
const PALETTES = {
	default: {
		green: "#48d078",
		"dark green": "#1c7c4c",
		turquoise: "#50e8d8",
		blue: "#3478e0",
		red: "#e84850",
		"dark red": "#a82840",
		gold: "#ffe070",
		"dark gold": "#d08c24",
		edge: "#28222c",
		shadow: "#28222c",
	},
};

/** The key of each color in the rows of the character. */
const KEYS = {
	g: "green",
	G: "dark green",
	t: "turquoise",
	b: "blue",
	r: "red",
	R: "dark red",
	y: "gold",
	Y: "dark gold",
	o: "edge",
	H: "shadow",
} as const;

/** How a fan of feathers opens: where they start, how far each way they turn, and how long they are. */
interface Fan {
	x: number;
	y: number;
	/** The angles it goes between, in radians from straight up. */
	from: number;
	to: number;
	feathers: number;
	length: number;
}

/** A fan of feathers: green ones with room between their tips, over a ring of blue and one of red. */
function fan({ feathers, from, length, to, x, y }: Fan) {
	let { height, width } = TALL;
	return new Bitmap({ width, height, palettes: PALETTES })
		.paint((column, row) => {
			let [across, up] = [column - x, y - row];
			let turn = (Math.atan2(across, up) - from) / (to - from);
			let away = Math.hypot(across, up);
			if (turn < 0 || turn > 1 || away > length) return null;
			let within = (turn * feathers) % 1;
			if (away > length - 2.4 && Math.abs(within - 0.5) > 0.3) return null;
			if (away > length - 3.8) return within < 0.5 ? "green" : "dark green";
			if (away > length - 4.8) return "turquoise";
			if (away > length - 5.8) return "blue";
			if (away < 3) return "gold";
			return within < 0.5 ? "red" : "dark red";
		})
		.outline("edge");
}

/** The fan from the front, which from behind covers the head down to the nape. */
const OPEN = fan({ x: 11.5, y: 15, from: -1.75, to: 1.75, feathers: 13, length: 11.6 });
const NAPE = 17;

/** The fan from the side, swept back. */
const SWEPT = fan({ x: 10, y: 15, from: -1.5, to: 0.2, feathers: 7, length: 12.4 });

/** The band from the front, with a feather that rises from its middle. */
const BAND = Bitmap.parse(
	[
		"....oooooooobooooooo....",
		"....oyyryyybtbyyryYo....",
		"....oYYYYYYYbYYYYYYo....",
		".....HHHHHHHHHHHHHH.....",
	],
	{ palettes: PALETTES, keys: KEYS },
);

/** The band from the side. */
const SIDE_BAND = Bitmap.parse(
	[
		"....oooooooooooooooo....",
		"....oyyryyyyryyyyrbo....",
		"....oYYYYYYYYYYYYYYo....",
		".....HHHHHHHHHHHHH......",
	],
	{ palettes: PALETTES, keys: KEYS },
);

/** The headdress from every side. */
export const MOCTEZUMA: HeadAttire = {
	colors: colorsOf(OPEN, KEYS),
	front: {
		down: [13, rowsOf(BAND, KEYS)],
		side: [13, rowsOf(SIDE_BAND, KEYS)],
		up: [0, rowsOf(OPEN.crop({ x: 0, y: 0, width: TALL.width, height: NAPE }), KEYS)],
	},
	behind: { down: [0, rowsOf(OPEN, KEYS)], side: [0, rowsOf(SWEPT, KEYS)] },
};
