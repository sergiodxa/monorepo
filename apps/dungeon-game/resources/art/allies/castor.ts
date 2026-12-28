/**
 * Castor, drawn as a creature of his own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

/** How Castor looks. */
export const CASTOR_LOOK = {
	light: "#ffc8c0",
	face: {
		palette: { o: "#2c1820", h: "#f0b848", w: "#f8f4ff", y: "#f8c848", s: "#f8cca4", x: "#2c5ca8" },
		grid: [".oooooo.", "ohhhhhho", "owwyywwo", "ohssssho", "osxssxso", ".osssso.", "..oooo.."],
	},
	creature: "castor",
	bits: ["#f8cca4", "#80b4f8", "#f8c848"],
} as const satisfies AllyLook;
