/**
 * The being of energy, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

/** How the being of energy looks. */
export const ENERGY_SPIRIT_LOOK = {
	light: "#d8c8ff",
	face: {
		palette: { o: "#2a1a6c", a: "#e6daff", b: "#b094ff", c: "#6c4ce0", g: "#a8f4ff" },
		grid: ["...oo...", "..oaao..", ".oabbbo.", "oabbbbco", "obooooco", "obgoogco", ".oooooo."],
	},
	creature: "energy-spirit",
} as const satisfies AllyLook;
