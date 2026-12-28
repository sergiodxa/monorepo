/**
 * Where the portals can leave somebody: only on ground a figure can stand on, clear of every doorway, and
 * joined on foot to where they were. So no portal gets anybody into a wall, over a hole or past a door.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "../../../types";

import { sizeOf, TILE } from "../../../floor";
import { fits, isBlocked, standingOn } from "../../../movement";
import { nextTile } from "../../../way-map";

/** The distances around a taken spot where a free one is looked for, and in how many directions. */
const AROUND = { rings: [0, 6, 12, 18, 24], ways: 8 } as const;

/** The pixels between two points of a way that are tried, few enough to notice the tip of a corner. */
const STRIDE = 2;

/** The tile under a figure's feet, counting along the rows. */
function tileUnder(room: Room, { x, y }: Vector): number {
	let { columns, rows } = sizeOf(room);
	let column = Math.min(columns - 1, Math.max(0, Math.floor(x / TILE)));
	let row = Math.min(rows - 1, Math.max(0, Math.floor((y - 3) / TILE)));
	return row * columns + column;
}

/** Whether somebody could walk from one spot to another without leaving the room. */
function isJoined(room: Room, from: Vector, to: Vector): boolean {
	let [start, goal] = [tileUnder(room, from), tileUnder(room, to)];
	return start === goal || nextTile(room, start, goal, standingOn) !== null;
}

/** Whether a portal can leave somebody on a spot who was on another. */
export function isOpen(room: Room, spot: Vector, from: Vector): boolean {
	return !isBlocked({ room }, spot) && isJoined(room, from, spot);
}

/** The free spot nearest to another, on whole pixels, for somebody who comes from a third, or null without one around. */
export function settle(room: Room, near: Vector, from: Vector): Vector | null {
	for (let far of AROUND.rings) {
		for (let way = 0; way < (far === 0 ? 1 : AROUND.ways); way++) {
			let turn = (way / AROUND.ways) * Math.PI * 2;
			let spot = {
				x: Math.round(near.x + Math.cos(turn) * far),
				y: Math.round(near.y + Math.sin(turn) * far),
			};
			if (isOpen(room, spot, from)) return spot;
		}
	}
	return null;
}

/**
 * The furthest spot in a direction somebody can stand on, up to a distance, with ground under every step of
 * the way; the one they are on when the first step is already taken.
 */
export function strideAhead(room: Room, from: Vector, way: Vector, distance: number): Vector {
	let last = { x: from.x, y: from.y };
	for (let far = STRIDE; far <= distance; far += STRIDE) {
		let spot = { x: from.x + way.x * far, y: from.y + way.y * far };
		if (!fits(room, spot)) break;
		if (!isBlocked({ room }, spot)) last = spot;
	}
	return last;
}

/** How far a point is from the line between two others. */
export function distanceFrom({ x, y }: Vector, from: Vector, to: Vector): number {
	let [dx, dy] = [to.x - from.x, to.y - from.y];
	let length = dx * dx + dy * dy;
	let along = length === 0 ? 0 : ((x - from.x) * dx + (y - from.y) * dy) / length;
	let share = Math.min(1, Math.max(0, along));
	return Math.hypot(x - from.x - dx * share, y - from.y - dy * share);
}
