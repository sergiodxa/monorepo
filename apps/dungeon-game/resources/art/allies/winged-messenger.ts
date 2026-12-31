/**
 * The winged messenger of the portals, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the winged messenger looks. */
export const WINGED_MESSENGER_LOOK = {
	light: "#a8ecff",
	face: Bitmap.parse(
		["..oooo..", ".ohhhho.", "wohhhhow", "wwggggww", ".wssssw.", ".oxssxo.", "..osSo.."],
		{
			palettes: {
				default: {
					o: "#241a40",
					w: "#ffffff",
					g: "#ffd860",
					h: "#c87838",
					s: "#f0c090",
					S: "#b87c58",
					x: "#2058a8",
				},
			},
		},
	),
	creature: "winged-messenger",
	bits: ["#ffffff", "#e0f0fc", "#ffd860"],
} as const satisfies AllyLook;
