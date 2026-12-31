/**
 * How an animal nobody rides moves about its room while it is met: where it would step, and a step of it
 * towards a point. All of them ask here, so none ends on spikes, in the water or through a door.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "../types";

import { fits, move } from "../movement";
import { sizeOf, TILE } from "../world/geometry";
import { SAFE_GROUND } from "../world/groups";

import { EDGE } from "./balance";

/** How far apart two points are. */
export function between(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/** How far a place is from the closest side of its room, in pixels. */
function insideBy(room: Room, { x, y }: Vector): number {
	let { columns, rows } = sizeOf(room);
	return Math.min(x, y, columns * TILE - x, rows * TILE - y);
}

/** Whether an animal would step there: dry ground, with nothing sharp, and no closer to a door than it was. */
export function isGood(room: Room, from: Vector, at: Vector): boolean {
	if (insideBy(room, at) < Math.min(EDGE, insideBy(room, from))) return false;
	let [column, row] = [Math.floor(at.x / TILE), Math.floor((at.y - 1) / TILE)];
	return fits(room, at) && SAFE_GROUND.includes(room.world?.ground[row]?.[column] ?? ".");
}

/** Whether an animal would go all the way to a point in a straight line. */
export function isClear(room: Room, from: Vector, to: Vector): boolean {
	let steps = Math.ceil(between(from, to) / 4);
	for (let index = 1; index <= steps; index++) {
		let share = index / steps;
		let at = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
		if (!isGood(room, from, at)) return false;
	}
	return true;
}

/** Takes an animal some pixels along a way, and never past the point it goes to. It answers whether it got there. */
export function stepTo(
	room: Room,
	animal: Vector,
	goal: Vector,
	way: Vector,
	pixels: number,
): boolean {
	let left = between(animal, goal);
	if (left <= pixels) {
		Object.assign(animal, { x: goal.x, y: goal.y });
		return true;
	}
	move(room, animal, { x: way.x * pixels, y: way.y * pixels });
	return false;
}
