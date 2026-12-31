/**
 * How the iron beast looks: the color of its orders, its face, and the creature a room draws it as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the iron beast looks. */
export const IRON_BEAST_LOOK = {
	light: "#c8d8f4",
	face: Bitmap.parse(
		["ow....wo", "owo..owo", ".oaaabo.", "oaabbbco", "oroaboro", ".oabbco.", "..obbo.."],
		{
			palettes: {
				default: {
					o: "#1d1626",
					a: "#d8e0ec",
					b: "#8c9ab8",
					c: "#525e80",
					w: "#ffffff",
					r: "#f05840",
				},
			},
		},
	),
	creature: "iron-beast",
} as const satisfies AllyLook;
