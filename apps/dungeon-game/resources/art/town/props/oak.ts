/**
 * The oaks of the town, in two shapes so two of them side by side look apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

import type { Clump } from "./leaves";

import { leafAt } from "./leaves";

/** A leafy tree, three tiles by three, standing on the middle one of its lower row. */
export function drawOak(variant: number): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	sketch.each((x, y) => {
		let half = 6 + Math.max(0, y - 80) * 0.6;
		if (y < 58 || y > 88 || Math.abs(x - 48) > half) return null;
		return band(
			(x - 48) / half + (grain(x, y >> 2, 91) - 0.5) * 0.8,
			[
				[-0.3, "E"],
				[0.4, "F"],
			],
			"G",
		);
	});
	let clumps: Clump[] =
		variant === 0
			? [
					[48, 34, 26],
					[26, 44, 17],
					[70, 44, 17],
					[36, 24, 17],
					[60, 22, 16],
					[48, 50, 19],
					[47, 14, 12],
				]
			: [
					[48, 38, 25],
					[70, 36, 17],
					[27, 40, 18],
					[58, 22, 17],
					[38, 20, 16],
					[36, 52, 15],
					[60, 52, 16],
				];
	sketch.each((x, y) => leafAt(x, y, clumps, 92 + variant));
	return ground(outline(sketch), 48, 86, 26, 7);
}

/** The oaks, a frame for each shape. */
export const OAKS: Family = familyOf({ "0": drawOak(0), "1": drawOak(1) }, TOWN_PALETTE);
