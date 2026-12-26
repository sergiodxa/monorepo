/**
 * The being of ice, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

/** How the being of ice looks. */
export const ICE_ELEMENTAL_LOOK = {
	light: "#b0e8ff",
	face: {
		palette: { o: "#1c3060", a: "#c8f0ff", b: "#7cc4f0", c: "#3c78c0", x: "#b0ffff", e: "#1c3468" },
		grid: ["..o.o.o.", ".oaobobo", ".oabbcco", "oabbbcco", "obexxeco", ".obeeco.", "..obco.."],
	},
	creature: "ice-elemental",
} as const satisfies AllyLook;
