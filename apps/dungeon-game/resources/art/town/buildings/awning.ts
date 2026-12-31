/**
 * The awning of the shop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A striped awning over a shop's window, two tiles wide. */
function drawAwning(): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		if (x < 1 || x > 62 || y < 4 || y > 27) return null;
		let isRed = Math.floor((x + 1) / 8) % 2 === 0;
		let end = 24 + ((x + 1) % 8 > 0 && (x + 1) % 8 < 7 ? 3 : 0);
		if (y > end) return null;
		if (x === 1 || x === 62 || y === 4 || y === end) return "0";
		if (y > 18) return isRed ? "4" : "C";
		if (y === 18) return isRed ? "5" : "D";
		return y < 8 ? (isRed && "2") || "R" : (isRed && "3") || "A";
	});
}

/** The awning, as wide as a window with its shutters. */
export const AWNING: Bitmap = drawn(drawAwning(), TOWN_PALETTE);
