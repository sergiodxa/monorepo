/**
 * Land height. The elevation layer stores whole steps of `config.elevationStep` metres above sea
 * level, one byte per tile; water tiles store their surface's height, so the sea is water at
 * sea level. Rules read heights in metres through `elevationAt` and never the raw layer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";
import type { World } from "./world";

import { TERRAIN } from "./catalog";

/** The height of the sea's surface, in metres; no land lies below it. */
export const SEA_LEVEL = 0;

/** The highest step the one-byte elevation layer holds. */
export const MAX_ELEVATION_LEVEL = 255;

/** The tile's height above sea level in metres; a water tile answers its surface's height. */
export function elevationAt(world: World, point: Point): number {
	return world.layers.elevation.get(point) * world.data.config.elevationStep;
}

/** The layer step nearest `metres`, clamped to what the layer can hold. */
export function levelFor(metres: number, step: number): number {
	return Math.max(0, Math.min(MAX_ELEVATION_LEVEL, Math.round(metres / step)));
}

/** Whether the tile is sea: water whose surface lies at sea level. */
export function isSea(world: World, point: Point): boolean {
	return (
		world.layers.terrain.inBounds(point) &&
		world.layers.terrain.get(point) === TERRAIN.water &&
		elevationAt(world, point) === SEA_LEVEL
	);
}

/** Whether the tile holds water of any kind: sea, river or lake. */
export function isWater(world: World, point: Point): boolean {
	return world.layers.terrain.inBounds(point) && world.layers.terrain.get(point) === TERRAIN.water;
}
