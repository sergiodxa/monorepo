/**
 * The icon of a pair of sandals, open and lighter than boots, in leather until a set gives it the tones of its
 * own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** A pair of sandals: the straps over the sole. */
export const SANDALS = Bitmap.parse(
	[
		"................",
		"................",
		"................",
		"................",
		"...e.......e....",
		"..eee.....eee...",
		"..e.e.....e.e...",
		"..eee.....eee...",
		".aeeae...aeeae..",
		".abebea..abebea.",
		".abbebb..abbebb.",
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
				strap: "#e0a868",
			},
		},
		keys: { a: "light", b: "middle", c: "dark", e: "strap" },
	},
).outline("edge");
