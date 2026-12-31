/**
 * The golem of earth, drawn as the one that lives in the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the golem looks. */
export const GOLEM_LOOK = {
	light: "#ffd890",
	face: Bitmap.parse(
		[".oooooo.", "oaaaabbo", "oabbbbco", "oeebbeeo", "obbbbcco", "obccccco", ".oooooo."],
		{
			palettes: {
				default: { o: "#241c18", a: "#f0e0b8", b: "#d0b888", c: "#a08058", e: "#40d0a8" },
			},
		},
	),
	creature: "stone-golem",
} as const satisfies AllyLook;
