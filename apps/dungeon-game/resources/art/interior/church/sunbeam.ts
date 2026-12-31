/**
 * The light that the windows of the church leave on its floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../../sprite";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";

import { archAt } from "./stone";

/** The light a window leaves on the floor by day, leaning away from it, two tiles wide and two high. */
function drawSunbeam(): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => {
		let across = x - 5 - y * 0.36;
		let far = archAt(across, 60 - y, 11.5, 14, 12);
		if (y < 4 || far > 0) return null;
		let isLead = Math.abs(across - 11.5) < 0.6 || y % 14 === 3;
		if (isLead) return null;
		let pane = Math.floor((y - 4) / 14) + (across < 11.5 ? 0 : 2);
		return ["Ⅰ", "Ⅱ", "Ⅲ"][pane % 3]!;
	});
}

/** The colors that the glass leaves on the floor, over whatever is there. */
export const SUNBEAM_COLORS: Palette = { Ⅰ: "#ff8a7840", Ⅱ: "#ffe08a58", Ⅲ: "#74b0ff48" };

/** The light, whose colors let the floor show through. */
export const SUNBEAM: Bitmap = drawn(drawSunbeam(), SUNBEAM_COLORS);
