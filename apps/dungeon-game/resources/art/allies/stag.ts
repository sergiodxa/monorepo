/**
 * How the white stag looks: the color of its orders and its face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

import { LEAVES } from "./leaves";

/** How the white stag looks. */
export const STAG_LOOK = {
	light: "#f4fff0",
	face: Bitmap.parse(
		["yo.oo.oy", "oyo..oyo", ".oywwyo.", "owwwwwwo", "oxwwwwxo", ".oiwwio.", "gg.oo.gg"],
		{
			palettes: {
				default: {
					o: "#2c2a38",
					w: "#f8fcf4",
					i: "#c4d8d8",
					x: "#48b868",
					y: "#ffd860",
					g: "#8ce04c",
				},
			},
		},
	),
	creature: "grove-stag",
	bits: LEAVES,
} as const satisfies AllyLook;
