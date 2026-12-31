/**
 * The being of air, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the being of air looks. */
export const AIR_ELEMENTAL_LOOK = {
	light: "#b8ffd8",
	face: Bitmap.parse(
		["oo..o...", "oaoobo.o", ".oabbobo", "oabbbbco", "obxooxco", "obooooco", ".obbcco."],
		{
			palettes: {
				default: { o: "#1c4a44", a: "#e0fff0", b: "#98e8c4", c: "#4ca890", x: "#e8ffb0" },
			},
		},
	),
	creature: "air-elemental",
} as const satisfies AllyLook;
