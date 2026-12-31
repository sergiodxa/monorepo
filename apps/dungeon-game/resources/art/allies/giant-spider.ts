/**
 * The giant spider of the threads, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { AllyLook } from "./look";

/** How the giant spider looks. */
export const GIANT_SPIDER_LOOK = {
	light: "#fff0b0",
	face: Bitmap.parse(
		["..oooo..", ".owggwo.", "owwggwwo", "owxwwxwo", "owxwwxbo", ".owhhbo.", "..oooo.."],
		{
			palettes: {
				default: {
					o: "#3c2c38",
					w: "#fffcf0",
					b: "#d8ccd0",
					g: "#ffd050",
					h: "#c88828",
					x: "#2c4478",
				},
			},
		},
	),
	creature: "giant-spider",
	bits: ["#fffcf0", "#d8ccd0", "#ffd050"],
	thread: "#fffcf0",
} as const satisfies AllyLook;
