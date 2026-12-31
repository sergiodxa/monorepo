/**
 * The icon of the mail of Beowulf, for the menus and for what lies on the floor.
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
		ring: "#a8b8cc",
		"bright ring": "#e4ecf8",
		"dark ring": "#5c6c88",
		gold: "#ffd048",
		leather: "#8c5034",
		"dark leather": "#5e3324",
		buckle: "#e8a030",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	o: "edge",
	a: "ring",
	b: "bright ring",
	A: "dark ring",
	y: "gold",
	k: "leather",
	K: "dark leather",
	g: "buckle",
} as const;

/** A shirt of rings with a neck of gold and a belt. */
export const BEOWULF_ICON = Bitmap.parse(
	[
		"................",
		"....aab..baa....",
		"..aabaabbaabaA..",
		".abaabaooabaabA.",
		".baabaabaabaabA.",
		".abA.abyyaba.AA.",
		".aA..bayyabA.AA.",
		".....abaabaA....",
		".....baabaAA....",
		".....kkggkkK....",
		".....abaabaA....",
		"....abaabaabA...",
		"....baabaabaA...",
		"....AAAAAAAAA...",
		"................",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
).outline("edge");
