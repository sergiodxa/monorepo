/**
 * The bay over the altar in the middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import { nicheAt } from "./niche";
import { roseAt } from "./rose";
import { stoneAt } from "./stone";

/**
 * The bay over the altar in the middle, four tiles wide and three and a half high, which rises past the
 * wall as a gable under the blue roof to make room for the rose window.
 */
function drawBay(): Sketch {
	return new Sketch(112, TILE * 4).each((x, y) => {
		let across = Math.abs(x - 63.5);
		let roof = 2 + across * 0.42;
		if (y < roof || across > 62) return null;
		let under = y - roof;
		if (under < 1.2 || across > 61) return "0";
		if (under < 3) return "α";
		if (under < 6) return x < 64 ? "β" : "γ";
		if (under < 8) return "ε";
		if (across > 52 && y > 34) {
			if (across < 53) return "0";
			let isBand = y < 42 || y > 104;
			if (isBand) return y % 8 === 1 ? "l" : "R";
			return band(
				x < 64 ? x - 2 : x - 117,
				[
					[2, "R"],
					[6, "U"],
				],
				"k",
			);
		}
		return roseAt(x, y) ?? nicheAt(x, y, 63.5, 104, 32) ?? stoneAt(x, y);
	});
}

/** The bay with its rose window. */
export const BAY: Bitmap = drawn(drawBay(), TOWN_PALETTE);
