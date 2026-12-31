/**
 * The icon of the shield of orichalcum.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The orichalcum shield, with wings and a stone set over a crimson band. */
export const ORICHALCUM_SHIELD_ICON = Bitmap.parse(
	[
		"oo............oo",
		"obo...oooo...oAo",
		"obbo.obbyyo.oyAo",
		"obyboobyyyooyyAo",
		"obyyybbyyyyyyyAo",
		"obyyybyrryyyyaAo",
		"obyyyyrwxryyyaAo",
		"obyyyyrxxryyyaAo",
		".obyyyyrryyyaAo.",
		".obyyyyyyyyyaAo.",
		"..obyyyccyyaAo..",
		"..obyyyccyyaAo..",
		"...obyyccyaAo...",
		"....obyyyaAo....",
		".....obyaAo.....",
		"......oooo......",
	],
	{
		palettes: {
			default: {
				o: EDGE,
				b: "#fffbc8",
				a: "#e08828",
				A: "#b06c20",
				y: "#ffd048",
				c: "#a03048",
				r: "#8c2c40",
				w: "#ffffff",
				x: "#58f0e0",
			},
		},
	},
);
