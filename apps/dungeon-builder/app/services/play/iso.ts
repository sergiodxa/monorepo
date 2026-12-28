/**
 * The way between tiles and the pixels of the drawings. Tiles lie as diamonds twice as wide as they are
 * tall: +x goes down and to the right, +y down and to the left. The corner of the first tile is the origin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "~/app/services/game/types";

import { TILE_HEIGHT, TILE_WIDTH } from "~/resources/art/types";

/** Where a place of the floor is, in art pixels. */
export function toPixels({ x, y }: Point): Point {
	return { x: ((x - y) * TILE_WIDTH) / 2, y: ((x + y) * TILE_HEIGHT) / 2 };
}

/** The place of the floor at an art pixel. */
export function toFloor({ x, y }: Point): Point {
	let across = x / (TILE_WIDTH / 2);
	let down = y / (TILE_HEIGHT / 2);
	return { x: (across + down) / 2, y: (down - across) / 2 };
}

/** The middle of a tile, which is where its picture stands. */
export function centerOf({ x, y }: Point): Point {
	return { x: Math.floor(x) + 0.5, y: Math.floor(y) + 0.5 };
}
