/**
 * The tall windows of the church.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import { archAt, glassAt } from "./stone";

/** A tall window of colored glass in its frame of stone, one tile wide and two high. */
function drawGlass(): Sketch {
	return new Sketch(TILE * 2, TILE).each((x, y) => {
		let far = archAt(x, y, 15.5, 16, 9);
		if (y > 57 || y < 1 || far > 4) return null;
		if (y > 51) {
			if (y === 57) return "0";
			return y === 52 ? "R" : band(y, [[55, "k"]], "m");
		}
		if (far > 3) return "0";
		if (far > 0.8) return x < 16 ? "R" : "l";
		return far > -0.4 ? "0" : glassAt(x, y);
	});
}

/** The window with the light of the day behind it. */
export const GLASS: Bitmap = drawn(drawGlass(), TOWN_PALETTE);
