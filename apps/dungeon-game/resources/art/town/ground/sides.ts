/**
 * The sides and the corners of a tile, by which edges and shadows are named.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { TILE } from "../../sketch";

/** The sides of a tile, and how far a pixel is from each. */
export const SIDES = {
	n: (_x: number, y: number) => y,
	e: (x: number, _y: number) => TILE - 1 - x,
	s: (_x: number, y: number) => TILE - 1 - y,
	w: (x: number, _y: number) => x,
} as const;

/** A side of a tile. */
export type TileSide = keyof typeof SIDES;

/** The corners, by the two sides that make them. */
export const CORNERS: ReadonlyArray<readonly [TileSide, TileSide]> = [
	["n", "e"],
	["s", "e"],
	["s", "w"],
	["n", "w"],
];
