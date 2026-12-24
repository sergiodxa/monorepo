/**
 * The way a person walks through a room: around walls, water and pillars, and also around the spikes
 * and the spores anyone would keep their feet away from while another way is left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "../services/game/types";

import { directionTo } from "../services/game/combat";
import { isSolid, sizeOf, STEPS, TILE } from "../services/game/floor";
import { standingOn, wayTo } from "../services/game/movement";
import { groundAt } from "../services/game/world/conditions";

/** Whether nobody would choose to step on a point. */
export function isNasty(room: Room, at: Vector): boolean {
	let ground = groundAt(room, at);
	return ground === "^" || ground === "%";
}

/** The direction to walk in to reach a point, keeping off spikes and spores when there is a way. */
export function carefulWay(room: Room, from: Vector, to: Vector): Vector {
	let isPlain = room.world === undefined || !room.world.ground.some((row) => /[%^]/.test(row));
	if (isPlain) return wayTo(room, from, to);
	let { columns, rows } = sizeOf(room);
	/** The index of the tile under a figure's feet, counting along the rows. */
	function tileUnder({ x, y }: Vector): number {
		return Math.floor((y - 3) / TILE) * columns + Math.floor(x / TILE);
	}
	let start = tileUnder(from);
	if (start === tileUnder(to)) return directionTo(from, to);
	let reached = new Set([tileUnder(to)]);
	for (let tile of reached) {
		for (let { x, y } of Object.values(STEPS)) {
			let next = tile + y * columns + x;
			let row = Math.floor(next / columns);
			if (row < 0 || row >= rows || (y === 0 && row !== Math.floor(tile / columns))) continue;
			let middle = standingOn(tile % columns, Math.floor(tile / columns));
			if (next === start) return directionTo(from, middle);
			let spot = standingOn(next % columns, row);
			if (!isSolid(room, spot.x, spot.y) && !isNasty(room, spot)) reached.add(next);
		}
	}
	return wayTo(room, from, to);
}
