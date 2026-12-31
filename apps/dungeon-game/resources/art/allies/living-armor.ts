/**
 * The living armor, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the living armor looks. */
export const LIVING_ARMOR_LOOK = {
	light: "#ffd8a0",
	face: Bitmap.parse(
		["...rr...", "..oyro..", ".oaabbo.", "oaaybbbo", "ooyoyyoo", "oabbbbco", ".oooooo."],
		{
			palettes: {
				default: {
					o: "#1d1626",
					a: "#d0d8e8",
					b: "#8490b0",
					c: "#4a5274",
					y: "#ffd860",
					r: "#f48a3c",
				},
			},
		},
	),
	creature: "living-armor",
} as const satisfies AllyLook;
