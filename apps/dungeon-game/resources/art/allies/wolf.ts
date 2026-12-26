/**
 * How the wolf of nature looks: the color of its orders and its face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

import { LEAVES } from "./leaves";

/** How the wolf looks. */
export const WOLF_LOOK = {
	light: "#d4ff9c",
	face: {
		palette: { o: "#2c1a18", a: "#e0ac74", b: "#a87048", w: "#fff0d8", x: "#7dff8c", g: "#8ce04c" },
		grid: ["oo....oo", "oaooooao", "oaaaaaao", "oxoaaoxo", "obwoowbo", ".owwwwo.", "gg.oo.gg"],
	},
	creature: "grove-wolf",
	bits: LEAVES,
} as const satisfies AllyLook;
