/**
 * The icon of the bow in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../sprite";

import { trace } from "../icon-lines";

import { WOODEN_ICONS } from "./weapon-colors";

/** Its rows, which other bows start from. */
export const BOW_ICON: Grid = trace((x, y) => {
	if (x === y && x > 1 && x < 14) return "w";
	if (x <= y) return null;
	let radius = Math.hypot(x - 5, y - 10);
	if (radius < 7.4 || radius > 9.3) return null;
	if (Math.abs(x + y - 15) <= 2) return "g";
	return radius > 8.4 ? "k" : "K";
});

/** A bow with an arrow's width between its wood and its string. */
export const BOW = Bitmap.parse(BOW_ICON, { palettes: WOODEN_ICONS });
