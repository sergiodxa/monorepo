/**
 * The valkyrie of runes, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LEAPS, TENDS } from "../creatures/valkyrie";

import type { AllyLook } from "./look";

/** How the valkyrie looks. */
export const VALKYRIE_LOOK = {
	light: "#a8bcff",
	face: Bitmap.parse(
		["w.oooo.w", "wonyynow", "oyyyyyyo", "ohsssSho", "ohesseho", "ohssSSho", ".oooooo."],
		{
			palettes: {
				default: {
					o: "#1d1626",
					w: "#ffffff",
					n: "#b4c0dc",
					y: "#ffd860",
					h: "#f09850",
					s: "#ffd8b8",
					S: "#dc9c80",
					e: "#3c6cd8",
				},
			},
		},
	),
	creature: "valkyrie",
	conditions: [{ phase: 0 }, { phase: LEAPS }, { phase: TENDS }],
	bits: ["#ffffff", "#d4def8", "#ffd860"],
} as const satisfies AllyLook;
