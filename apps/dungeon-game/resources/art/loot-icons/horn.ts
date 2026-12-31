/**
 * The icon of the horn that casts spells, in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../sprite";

import { trace } from "../icon-lines";

import { FOCUS_ICONS } from "./focus-colors";

/** Its rows, which other horns start from. */
export const HORN_ICON: Grid = trace((x, y) => {
	let [across, down] = [x - 8.6, y - 3.4];
	let turn = Math.atan2(down, -across) / Math.PI;
	if (turn < -0.08 || turn > 0.98) return null;
	let away = Math.hypot(across, down) - 6.2;
	let thick = 2.9 * (1 - turn * 0.86);
	if (Math.abs(away) > thick) return null;
	let isShade = away > thick * 0.25;
	if (turn < 0.06 || Math.abs(turn - 0.42) < 0.035 || Math.abs(turn - 0.68) < 0.04) {
		return isShade ? "G" : "g";
	}
	if (Math.abs(turn - 0.24) < 0.07 && Math.abs(away) < 1) return turn < 0.24 ? "x" : "y";
	return isShade ? "d" : "w";
});

/** The horn of an animal: a wide mouth of metal, a curve that ends in a point, two rings and a crystal. */
export const HORN = Bitmap.parse(HORN_ICON, { palettes: FOCUS_ICONS });
