/**
 * The narrow window of colored glass of the church.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The narrow colored window of the church in its frame of stone, one tile wide and two high. */
function drawStained(): Sketch {
	return new Sketch(TILE * 2, TILE).each((x, y) => {
		let far = Math.hypot(x - 15.5, Math.min(0, y - 17));
		let isSill = y > 53;
		if (far > (isSill ? 14 : 12) || y > 59) return null;
		if (far > (isSill ? 13 : 11) || y === 59) return "0";
		if (isSill)
			return band(
				y,
				[
					[55, "U"],
					[58, "V"],
				],
				"X",
			);
		if (far > 7.5 || y > 51) {
			let along = y < 17 ? (Math.atan2(17 - y, x - 15.5) / Math.PI) * 5 : ((y - 17) / 9) % 1;
			if ((along + 1) % 1 < 0.12) return "Y";
			if (far < 8.6) return "X";
			return x < 16 ? "U" : "V";
		}
		if (far > 6.5 || y === 51) return "0";
		let lead = (x + y) % 8 === 0 || (x - y + 64) % 8 === 0;
		if (lead) return "8";
		let cell = grain(Math.floor((x + y) / 8), Math.floor((x - y + 64) / 8), 85);
		let isLit = (x + y) % 8 < 4;
		if (cell < 0.28) return isLit ? "2" : "3";
		if (cell < 0.52) return isLit ? "u" : "v";
		return cell < 0.76 ? "β" : "γ";
	});
}

/** The window, for the front of the church. */
export const STAINED: Bitmap = drawn(drawStained(), TOWN_PALETTE);
