/**
 * The columns of the nave.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** A column of the nave, one tile wide and three high: a square foot, a ribbed shaft and a gilded head. */
export function drawColumn(): Sketch {
	return new Sketch(TILE * 3, TILE).each((x, y) => {
		let across = Math.abs(x - 15.5);
		let block = (from: number, to: number, half: number) =>
			y >= from && y <= to && across < half + 1 ? { edge: across > half, from, to } : null;
		let slab = block(0, 7, 14.5) ?? block(80, 94, 14.5) ?? block(72, 80, 12.5);
		if (slab !== null) {
			if (slab.edge || y === slab.from || y === slab.to) return "0";
			if (y === slab.from + 1) return "R";
			return band(
				x,
				[
					[7, "U"],
					[20, "k"],
					[26, "l"],
				],
				"n",
			);
		}
		if (y < 8 || y > 71 || across > 11) return null;
		if (across > 10) return "0";
		if (y < 13)
			return y === 8 || y === 12
				? "w"
				: band(
						x,
						[
							[10, "u"],
							[20, "v"],
						],
						"w",
					);
		if (y < 16) return "m";
		if (Math.floor(x) % 5 === 0) return "m";
		return band(
			x,
			[
				[8, "R"],
				[14, "U"],
				[20, "k"],
				[24, "l"],
			],
			"n",
		);
	});
}

/** The column, from its foot to its capital. */
export const NAVE_COLUMN: Bitmap = drawn(drawColumn(), TOWN_PALETTE);
