/**
 * The icon of a pair of boots, in leather until a set gives it the tones of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** A pair of boots: the light, middle and dark of their tones, and the turn over their edge. */
export const BOOTS = Bitmap.parse(
	[
		"................",
		"................",
		"................",
		".eeee....eeee...",
		".eeeE....eeeE...",
		".abbc....abbc...",
		".abbc....abbc...",
		".abbc....abbc...",
		".abbbc...abbbc..",
		".abbbbc..abbbbc.",
		".bbbbbc..bbbbbc.",
		".cccccc..cccccc.",
		"................",
		"................",
		"................",
		"................",
	],
	{
		palettes: {
			default: {
				edge: EDGE,
				light: "#e0a868",
				middle: "#a86c38",
				dark: "#6c4020",
				turn: "#e0a868",
				"dark turn": "#a86c38",
			},
		},
		keys: { a: "light", b: "middle", c: "dark", e: "turn", E: "dark turn" },
	},
).outline("edge");
