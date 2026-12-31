/**
 * The cyclops, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { THROWS } from "../creatures/cyclops";

import type { AllyLook } from "./look";

/** How the cyclops looks. */
export const CYCLOPS_LOOK = {
	light: "#a4e4f0",
	face: Bitmap.parse(
		["..gooog.", ".oaaabo.", "oaowwobo", "oawxkwbo", "oaowwobo", "obwbbwco", ".ogggoo."],
		{
			palettes: {
				default: {
					o: "#1d1626",
					k: "#201430",
					a: "#b4dcc0",
					b: "#74a89c",
					c: "#46707c",
					w: "#ffffff",
					x: "#ffd048",
					g: "#58a860",
				},
			},
		},
	),
	creature: "cyclops",
	conditions: [{ phase: THROWS }],
} as const satisfies AllyLook;
