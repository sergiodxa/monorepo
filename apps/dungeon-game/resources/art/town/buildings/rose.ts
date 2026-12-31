/**
 * The round window of the church.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The round window over the way into the church. */
function drawRose(): string[] {
	return new Sketch()
		.each((x, y) => {
			let [across, down] = [x - 15.5, y - 15.5];
			let far = Math.hypot(across, down);
			if (far > 15) return null;
			if (far > 14 || (far > 11 && far <= 12)) return "0";
			if (far > 12) return across + down < 0 ? "R" : "C";
			if (far < 3) return "u";
			let petal = Math.floor((((Math.atan2(down, across) / Math.PI + 1) * 8 + 0.5) % 8) * 2) / 2;
			if (far < 4 || ((petal * 2) % 2 === 1 && far > 9)) return "0";
			return Math.floor(petal) % 2 === 0 ? band(far, [[7, "β"]], "γ") : band(far, [[7, "2"]], "3");
		})
		.tile();
}

/** The window, one tile. */
export const ROSE: Bitmap = drawn(drawRose(), TOWN_PALETTE);
