/**
 * The being of energy, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the being of energy looks. */
export const ENERGY_SPIRIT_LOOK = {
	light: "#d8c8ff",
	face: Bitmap.parse(
		["...oo...", "..oaao..", ".oabbbo.", "oabbbbco", "obooooco", "obgoogco", ".oooooo."],
		{
			palettes: {
				default: { o: "#2a1a6c", a: "#e6daff", b: "#b094ff", c: "#6c4ce0", g: "#a8f4ff" },
			},
		},
	),
	creature: "energy-spirit",
} as const satisfies AllyLook;
