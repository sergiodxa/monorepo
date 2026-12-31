/**
 * The being of fire, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the being of fire looks. */
export const FIRE_ELEMENTAL_LOOK = {
	light: "#ffc070",
	face: Bitmap.parse(
		["..oRo.o.", ".oRro.Ro", "oRrrRrRo", "orryyrro", "oroyyoro", "oryyyyro", ".orrrro."],
		{ palettes: { default: { o: "#4a1420", R: "#b83020", r: "#f07828", y: "#ffd048" } } },
	),
	creature: "fire-elemental",
} as const satisfies AllyLook;
