/**
 * Moving a figure through a room: it slides along walls and pillars, and foes stay out of doorways
 * so the character can always step back through one. It also finds the way around what is between two
 * figures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "./types";

import { directionTo } from "./combat";
import { isClear, isDoorway, isSolid, sizeOf, STEPS, TILE } from "./floor";

/** Half the width of a figure's feet, and how far they reach up from its position. */
const FEET = { half: 5, height: 6 } as const;

/** Whether a figure standing at a point would overlap something solid, or a doorway for a foe. */
function overlaps(room: Room, x: number, y: number, foe: boolean): boolean {
	let corners = [
		[x - FEET.half, y],
		[x + FEET.half, y],
		[x - FEET.half, y - FEET.height],
		[x + FEET.half, y - FEET.height],
	] as const;
	return corners.some(
		([cornerX, cornerY]) => isSolid(room, cornerX, cornerY) || (foe && isDoorway(cornerX, cornerY)),
	);
}

/** Whether the character's whole feet fit at a point of a room. */
export function fits(room: Room, { x, y }: Vector): boolean {
	return !overlaps(room, x, y, false);
}

/**
 * Moves a figure by a distance, one axis at a time so it slides along what it touches. Answers
 * whether it met something solid.
 */
export function move(
	room: Room,
	figure: Vector,
	by: Vector,
	{ foe = false }: { foe?: boolean } = {},
): boolean {
	let met = false;
	if (overlaps(room, figure.x + by.x, figure.y, foe)) met = by.x !== 0;
	else figure.x += by.x;
	if (overlaps(room, figure.x, figure.y + by.y, foe)) met = met || by.y !== 0;
	else figure.y += by.y;
	return met;
}

/** Whether a figure's whole feet can go straight from one point to another. */
function isStraight(room: Room, from: Vector, to: Vector): boolean {
	return [-FEET.half, FEET.half].every((x) =>
		[0, -FEET.height].every((y) =>
			isClear(room, { x: from.x + x, y: from.y + y }, { x: to.x + x, y: to.y + y }),
		),
	);
}

/** The pixels between the points where a run's feet are tried, few enough to notice the tip of a corner. */
const STRIDE = 2;

/** How far from the middle of whoever it goes for a run already lands, in pixels. */
const CONTACT = 12;

/** Whether a figure that runs straight at a point reaches it touching nothing on the way, not even a corner. */
export function canRun(room: Room, from: Vector, to: Vector): boolean {
	let distance = Math.hypot(to.x - from.x, to.y - from.y);
	let steps = Math.ceil(distance / STRIDE);
	for (let step = 1; step * STRIDE < distance - CONTACT; step++) {
		let share = step / steps;
		let at = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
		if (!fits(room, at)) return false;
	}
	return true;
}

/** Where a figure stands in the middle of a tile. */
export function standingOn(column: number, row: number): Vector {
	return { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE + FEET.height / 2 };
}

/**
 * The direction to walk in to reach a point: straight when nothing is in the way, and otherwise along
 * the shortest line of free tiles, so standing behind a pillar is never a place to hide.
 */
export function wayTo(room: Room, from: Vector, to: Vector): Vector {
	if (isStraight(room, from, to)) return directionTo(from, to);
	let { columns, rows } = sizeOf(room);
	/** The index of the tile under a figure's feet, counting along the rows. */
	function tileUnder({ x, y }: Vector): number {
		let column = Math.min(columns - 1, Math.max(0, Math.floor(x / TILE)));
		let row = Math.min(rows - 1, Math.max(0, Math.floor((y - FEET.height / 2) / TILE)));
		return row * columns + column;
	}
	let start = tileUnder(from);
	let reached = new Set([tileUnder(to)]);
	for (let tile of reached) {
		for (let { x, y } of Object.values(STEPS)) {
			let next = tile + y * columns + x;
			if (next === start) {
				return directionTo(from, standingOn(tile % columns, Math.floor(tile / columns)));
			}
			let row = Math.floor(next / columns);
			let isNeighbor = y !== 0 || row === Math.floor(tile / columns);
			let { x: middle, y: feet } = standingOn(next % columns, row);
			if (isNeighbor && row >= 0 && row < rows && !isSolid(room, middle, feet)) reached.add(next);
		}
	}
	return directionTo(from, to);
}

/** Whether nobody but the character can stand somewhere: something solid or a doorway takes it. */
export function isBlocked({ room }: { room: Room }, { x, y }: Vector): boolean {
	return [-5, 5].some((side) =>
		[0, -6].some((up) => isSolid(room, x + side, y + up) || isDoorway(x + side, y + up)),
	);
}
