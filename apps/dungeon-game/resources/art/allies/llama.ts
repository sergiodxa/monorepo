/**
 * How the celestial llama looks: the color of its orders and its face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the celestial llama looks. */
export const LLAMA_LOOK = {
	light: "#b8fff4",
	face: Bitmap.parse(
		["no....on", "on.oo.no", ".onnyno.", ".owonwo.", ".oniino.", ".oiooio.", "ryryryry"],
		{
			palettes: {
				default: {
					o: "#0c1030",
					n: "#4858b8",
					w: "#ffffff",
					i: "#c0c8f8",
					y: "#ffe07c",
					r: "#f05c7c",
				},
			},
		},
	),
	creature: "celestial-llama",
	bits: ["#4858b8", "#ffe07c", "#ffffff"],
} as const satisfies AllyLook;
