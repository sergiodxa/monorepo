/**
 * How the hawk of nature looks: the color of its orders and its face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

import { LEAVES } from "./leaves";

/** How the hawk looks. */
export const HAWK_LOOK = {
	light: "#ffe27a",
	face: Bitmap.parse(
		["..oooo..", ".oaaaao.", "oabaabao", "oxowwoxo", "owwyywwo", ".owyywo.", "gg.oo.gg"],
		{
			palettes: {
				default: {
					o: "#2c1a18",
					a: "#dc9458",
					b: "#a05c38",
					w: "#fff0d8",
					x: "#7dff8c",
					y: "#ffc648",
					g: "#8ce04c",
				},
			},
		},
	),
	creature: "grove-hawk",
	bits: LEAVES,
} as const satisfies AllyLook;
