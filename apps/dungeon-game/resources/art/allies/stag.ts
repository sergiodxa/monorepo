/**
 * How the white stag looks: the color of its orders and its face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

import { LEAVES } from "./leaves";

/** How the white stag looks. */
export const STAG_LOOK = {
	light: "#f4fff0",
	face: {
		palette: { o: "#2c2a38", w: "#f8fcf4", i: "#c4d8d8", x: "#48b868", y: "#ffd860", g: "#8ce04c" },
		grid: ["yo.oo.oy", "oyo..oyo", ".oywwyo.", "owwwwwwo", "oxwwwwxo", ".oiwwio.", "gg.oo.gg"],
	},
	creature: "grove-stag",
	bits: LEAVES,
} as const satisfies AllyLook;
