/**
 * The being of light, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the being of light looks. */
export const LIGHT_ELEMENTAL_LOOK = {
	light: "#fff0b0",
	face: Bitmap.parse(
		["oYYYYYYo", ".oooooo.", "..oYYo..", ".oYwyYo.", "oYawwaYo", "oyywwyYo", ".oyyyYo."],
		{
			palettes: {
				default: { o: "#9c5c28", w: "#ffffff", y: "#fff2c0", Y: "#ffcc60", a: "#a85c20" },
			},
		},
	),
	creature: "light-elemental",
} as const satisfies AllyLook;
