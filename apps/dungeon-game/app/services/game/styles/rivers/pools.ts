/**
 * The lava of a room as the snake knows it: where it is, the nearest of it to a place, and where two snakes
 * wait apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "../../types";

import { groundAt } from "../../world/conditions";
import { TILE } from "../../world/geometry";

/** The middles of the tiles of lava of each room, which never change. */
const POOLS = new WeakMap<Room, ReadonlyArray<Vector>>();

/** The middle of every tile of lava in a room; none in most. */
export function poolsOf(room: Room): ReadonlyArray<Vector> {
	let known = POOLS.get(room);
	if (known !== undefined) return known;
	let found = (room.world?.ground ?? []).flatMap((row, y) =>
		Array.from(row).flatMap((ground, x): Vector[] =>
			ground === "l" && room.tiles[y]?.[x] === "."
				? [{ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE + 3 }]
				: [],
		),
	);
	POOLS.set(room, found);
	return found;
}

/** Whether a point is over lava. */
export function isInLava(room: Room, at: Vector): boolean {
	return groundAt(room, at) === "l";
}

/** The place of the lava nearest to a point, away from some others while there is any that is; null without lava. */
export function nearestLava(
	room: Room,
	{ x, y }: Vector,
	taken: ReadonlyArray<Vector> = [],
): Vector | null {
	let far = (at: Vector) => Math.hypot(at.x - x, at.y - y);
	let pools = poolsOf(room);
	let free = pools.filter((at) =>
		taken.every((one) => Math.hypot(one.x - at.x, one.y - at.y) > TILE * 1.5),
	);
	let among = free.length > 0 ? free : pools;
	return among.reduce<Vector | null>(
		(best, at) => (best === null || far(at) < far(best) ? at : best),
		null,
	);
}
