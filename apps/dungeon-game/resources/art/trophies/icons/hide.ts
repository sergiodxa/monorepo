/**
 * The icon of the hide of Leviathan.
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
		fin: "#a0fff0",
		"dark fin": "#30b8b0",
		"light hide": "#68b8ff",
		hide: "#2c70d0",
		"dark hide": "#184088",
		glow: "#c8fff0",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	o: "edge",
	t: "fin",
	T: "dark fin",
	n: "light hide",
	m: "hide",
	M: "dark hide",
	c: "glow",
} as const;

/** A breastplate of blue scales with a fin on each shoulder and a line of light. */
export const HIDE_ICON = Bitmap.parse(
	[
		"................",
		"..ooo......ooo..",
		".otTooo..oootTo.",
		".oTonnmoomnmoTo.",
		"oTonnmMmmMnmmoTo",
		"oonnmMnmmnMnmMoo",
		".oomMnnccnnMmoo.",
		"...onnmccmnmo...",
		"...onmMccMnmo...",
		"...omMnccnMmo...",
		"...onnmccmnmo...",
		"...onmMccMnmo...",
		"...omMnccnMMo...",
		"....oonmmnoo....",
		"......oooo......",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
);
