/**
 * The order things are drawn in, from the back of the dungeon to the front, and which blocks of rock have
 * to be drawn again because they stand in front of something.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, World } from "~/app/services/game/types";

import { isDug } from "./walls";

/** Layers that share a place: what lies flat on a tile goes under whatever walks over it. */
export const LAYERS = { flat: -0.95, lying: -0.3, standing: 0, floating: 0.3 } as const;

export type Layer = keyof typeof LAYERS;

/** How close to the camera something is; the larger is drawn later. */
export function depthOf({ x, y }: Point, layer: Layer = "standing"): number {
	return x + y + LAYERS[layer];
}

/** The blocks of rock beside a place on the side of the camera, by their index in the tiles. */
export function rocksInFront(world: World, at: Point): number[] {
	let [x, y] = [Math.floor(at.x), Math.floor(at.y)];
	let found: number[] = [];
	for (let [right, down] of [
		[1, 0],
		[0, 1],
		[1, 1],
	] as const) {
		let [column, row] = [x + right, y + down];
		if (column >= world.width || row >= world.height || isDug(world, column, row)) continue;
		found.push(row * world.width + column);
	}
	return found;
}
