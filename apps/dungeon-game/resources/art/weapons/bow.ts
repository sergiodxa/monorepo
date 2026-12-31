/**
 * The bow, aimed to the right, at each moment of drawing it. The metal shows on its tips and its grip, over wood
 * of its own, and each metal is a palette of the same sprite.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { METAL_COLORS } from "./palettes";
import { bowOf } from "./pulls";

/** The colors of the bow in each metal: over those of the metal, its wood in two tones and its string. */
const PALETTES = {
	default: {
		...METAL_COLORS.iron,
		b: "#d8a060",
		a: "#c08850",
		k: "#a86c38",
		K: "#6c4020",
		w: "#e8e0d0",
	},
	steel: { ...METAL_COLORS.steel, a: "#d4e4fa", k: "#a8c0e8", K: "#6c88bc", w: "#c4d0e4" },
	orichalcum: { ...METAL_COLORS.orichalcum, k: "#f0a830", K: "#b06018", w: "#c8fff4" },
};

/** The bow, in iron as it is. */
export const BOW = bowOf(
	[
		"oo......",
		"ogoo....",
		".obko...",
		"..obko..",
		"...obko.",
		"...oakKo",
		"....oaKo",
		"....ogGo",
		"....ogGo",
	],
	PALETTES,
);
