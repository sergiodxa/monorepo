/**
 * How high each block of rock stands. A wall stands tall behind the tiles it closes, and is cut low where
 * it would hide a dug tile, so the inside of the dungeon is always seen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "~/app/services/game/types";

export type RockHeight = "tall" | "low" | "buried";

/** What the height of a wall depends on. */
export interface WallOptions {
	/** How many tiles straight up the screen a tall block covers. */
	reach: number;
	/** Cuts every wall, so the rock behind them can be pointed at. */
	isCut: boolean;
}

/** The tiles around one, corners included. */
const AROUND = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => ({ x, y })));

/** Whether a tile is inside the floor and dug. */
export function isDug(world: World, x: number, y: number): boolean {
	if (x < 0 || y < 0 || x >= world.width || y >= world.height) return false;
	return world.tiles[y * world.width + x]?.ground === "floor";
}

/** How a block of rock stands, by the dug tiles near it. */
export function rockHeight(world: World, x: number, y: number, options: WallOptions): RockHeight {
	let touches = AROUND.some((step) => isDug(world, x + step.x, y + step.y));
	if (!touches) return "buried";
	return options.isCut || hides(world, x, y, options.reach) ? "low" : "tall";
}

/**
 * Whether a tall block would cover a dug tile: the ones beside it up the screen, and the column behind
 * it as far as it reaches.
 */
function hides(world: World, x: number, y: number, reach: number): boolean {
	for (let far = 0; far <= reach; far += 1) {
		if (far > 0 && isDug(world, x - far, y - far)) return true;
		if (far === reach) break;
		if (isDug(world, x - far - 1, y - far) || isDug(world, x - far, y - far - 1)) return true;
	}
	return false;
}
