/**
 * How the marble warrior looks in the interface: its face beside the mana, the color of its orders, and the creature
 * it is drawn as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the marble warrior looks. */
export const MARBLE_WARRIOR_LOOK = {
	light: "#ffe8b0",
	face: Bitmap.parse(
		["..orRo..", ".oarRbo.", "oaarRbco", "oyyyyyyo", "oakkkkco", "oaakkcco", ".oa.oco."],
		{
			palettes: {
				default: {
					o: "#1d1626",
					r: "#5c88d8",
					R: "#34509c",
					a: "#fcf8f8",
					b: "#ccc4d0",
					c: "#8c84a0",
					y: "#e8b040",
					k: "#2c2038",
				},
			},
		},
	),
	creature: "marble-warrior",
} as const satisfies AllyLook;
