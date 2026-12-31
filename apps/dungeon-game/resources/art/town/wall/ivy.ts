/**
 * The ivy that hangs from the wall and the one that climbs it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A leaf of the ivy at a pixel. */
function leafAt(x: number, y: number): string {
	return band(
		grain(x, y, 175),
		[
			[0.14, "I"],
			[0.42, "J"],
			[0.75, "K"],
		],
		"L",
	);
}

/** Ivy that hangs from the battlements down the face of the wall, three tiles high. */
export function drawIvy(variant: number): Sketch {
	return new Sketch(TILE * 3, TILE).each((x, y) => {
		let end = 26 + variant * 14 + grain((x >> 2) + variant * 9, 1, 173) * 46;
		let sway = Math.sin(y / (9 + variant) + variant * 2) * 3;
		let isBare = Math.abs(x - 16 + sway) > 14 - y / 9;
		if (y > end || isBare || grain(x >> 1, (y >> 1) + variant * 40, 174) > 0.82) return null;
		return leafAt(x, y);
	});
}

/** The middle, the height and the half width of every clump of a patch, in pixels. */
const CLUMPS: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>> = [
	[
		[20, 24, 15],
		[44, 13, 14],
	],
	[[14, 9, 11]],
	[
		[34, 38, 18],
		[16, 17, 13],
		[54, 11, 8],
	],
	[
		[24, 14, 20],
		[50, 7, 11],
	],
];

/** Ivy that climbs from the foot of the wall, two tiles by two. */
function drawClimber(variant: number): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => {
		let up = TILE * 2 - y;
		let grows = CLUMPS[variant]!.some(([middle, height, half]) => {
			let share = Math.abs(x - middle) / half;
			let ragged = grain(x >> 1, variant, 177) * 6;
			return share < 1 && up < height * (1 - share ** 2) + ragged * (1 - share);
		});
		if (!grows || grain(x >> 1, y >> 1, 178 + variant) > 0.86) return null;
		return up < 5 && grain(x, y, 179) > 0.4 ? "M" : leafAt(x, y);
	});
}

/** How many shapes of ivy hang from the wall and climb it. */
export const WALL_VARIANTS = { ivy: 3, climber: CLUMPS.length } as const;

/** The ivy that hangs from the battlements, by its shape. */
export const HANGING_IVY: Family = familyOf(
	Object.fromEntries(
		Array.from({ length: WALL_VARIANTS.ivy }, (_, index) => [index, drawIvy(index)]),
	),
	TOWN_PALETTE,
);

/** The ivy that climbs from the ground, by its shape. */
export const CLIMBERS: Family = familyOf(
	Object.fromEntries(
		Array.from({ length: WALL_VARIANTS.climber }, (_, index) => [index, drawClimber(index)]),
	),
	TOWN_PALETTE,
);
