/**
 * The being of thunder, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the being of thunder looks. */
export const THUNDER_ELEMENTAL_LOOK = {
	light: "#fff0a0",
	face: Bitmap.parse(
		["o..oo..o", "yo.oyo.y", ".vooyoov", ".oyyyyyo", "oywwwwyo", "oyowwoyo", ".oYyyYo."],
		{
			palettes: {
				default: { o: "#30206c", v: "#8c68e8", y: "#fff078", Y: "#f0b838", w: "#ffffff" },
			},
		},
	),
	creature: "thunder-elemental",
} as const satisfies AllyLook;
