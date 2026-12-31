/**
 * The icon of the sandals that fly, in leather until a set gives them the tones of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** A pair of sandals with a wing at each heel. */
export const WINGED_SANDALS = Bitmap.parse(
	[
		"................",
		"................",
		"................",
		".ww......ww.....",
		".wwe.....wwe....",
		"..wwee....wwee..",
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
				wing: "#ffffff",
			},
		},
		keys: { a: "light", b: "middle", c: "dark", e: "strap", w: "wing" },
	},
).outline("edge");
