/**
 * How the standard-bearer looks: its face in the corner, the light of its bar and the creature it is drawn as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

/** How the standard-bearer looks. */
export const STANDARD_BEARER_LOOK = {
	light: "#ffc0b0",
	face: {
		palette: {
			o: "#1d1626",
			h: "#f0b048",
			y: "#ffe090",
			s: "#f8c8a0",
			r: "#e84848",
			R: "#a82438",
			b: "#a87848",
		},
		grid: ["..oooobo", ".ohhorrr", "ohhhoryr", "oyyyorrR", "osososbo", "ossssobo", ".oooo.b."],
	},
	creature: "standard-bearer",
} as const satisfies AllyLook;
