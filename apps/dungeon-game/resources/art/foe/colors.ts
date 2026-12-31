/**
 * The colors of the foes of the first floors by their looks: bone for the skeletons and their kin, fur for the bat, and
 * one all in white for the instant a hit lands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

/** A figure drawn all in one color, for the instant a hit lands. */
const FLASH: Palette = { o: "#ffffff", b: "#ffffff", B: "#ffffff", e: "#ffffff" };

/** Bone colors, and the light in the eyes. The common look is the `default` one. */
export const BONES = {
	default: { o: "#1d1626", b: "#ece3cd", B: "#b3a48f", e: "#ffcf5a" },
	strong: { o: "#120f1d", b: "#7f8fb0", B: "#4f5a80", e: "#ff4b4b" },
	rare: { o: "#2b1038", b: "#b7f5e0", B: "#5cb8bd", e: "#ff6be0" },
	"rare-strong": { o: "#2b1038", b: "#e6b8ff", B: "#9a6bd0", e: "#ffe26b" },
	flash: FLASH,
} as const;

/** Fur colors. Only the common bat differs from the bones, so rare and strong read alike anywhere. */
export const FUR = {
	...BONES,
	default: { o: "#1d1626", b: "#d98a86", B: "#8c4560", e: "#ffe06a" },
} as const;
