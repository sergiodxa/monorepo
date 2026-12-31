/**
 * The wall on the sides of the town, seen from above.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { REPEAT } from "./bottom";
import { wayAt } from "./stone";

/** A tooth of a side wall seen from above, by the pixel from its back corner. */
function sideTooth(across: number, down: number, width: number): string | null {
	if (across < 0 || across >= width || down < 0 || down >= 24) return null;
	if (across === 0 || across === width - 1 || down === 0 || down === 23) return "0";
	if (down < 15) return across < 3 || down < 2 ? "R" : "U";
	if (down === 15) return "V";
	return across > width - 4 ? "Y" : "X";
}

/** The top of the wall on the left, two tiles across and four long: a way between two battlements. */
export function drawSide(): Sketch {
	return new Sketch(REPEAT, TILE * 2).each((x, y) => {
		if (x === 63) return "0";
		let down = y % 32;
		let outer = sideTooth(x, down, 17);
		let inner = sideTooth(x - 46, down, 17);
		if (outer !== null) return outer;
		if (inner !== null) return inner;
		if (x < 15)
			return x === 0
				? "0"
				: band(
						x,
						[
							[2, "U"],
							[11, "W"],
							[14, "X"],
						],
						"Y",
					);
		if (x > 47)
			return band(
				x,
				[
					[50, "Y"],
					[59, "W"],
				],
				"X",
			);
		if (x < 20) return "Y";
		return wayAt(y + 8, x - 20);
	});
}

/** A stretch of the wall on the left, which repeats down the map. */
export const SIDE: Bitmap = drawn(drawSide(), TOWN_PALETTE);
