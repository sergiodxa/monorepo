/**
 * How the bear of nature looks: the color of its orders and its face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

import { LEAVES } from "./leaves";

/** How the bear looks. */
export const BEAR_LOOK = {
	light: "#ffb86c",
	face: {
		palette: { o: "#2c1a18", a: "#a8743c", b: "#7c4c2c", w: "#e8c890", x: "#7dff8c", g: "#8ce04c" },
		grid: ["oo....oo", "oboooobo", "oaaaaaao", "oxaaaaxo", "oawwwwao", ".owoowo.", "gg.oo.gg"],
	},
	creature: "grove-bear",
	bits: LEAVES,
} as const satisfies AllyLook;
