/**
 * Where a spell goes: the right stick while it points somewhere and for a moment after, and otherwise
 * the way the character looks, with a light pull toward the nearest foe in front.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Room, Vector } from "../types";

import { directionTo } from "../combat";
import { isClear, isSolid } from "../floor";

import { AIM_ASSIST, AIM_LINGER } from "./balance";

/** How far the stick has to be pushed to count as aiming. */
const STICK = 0.35;

/** A direction one unit long, or null for one too short to mean anything. */
function unit({ x, y }: Vector, least = 0): Vector | null {
	let length = Math.hypot(x, y);
	return length <= least ? null : { x: x / length, y: y / length };
}

/** Remembers where the right stick pointed for a moment after it is let go. */
export class Aim {
	#stick: Vector | null = null;
	#left = 0;

	/** Reads the stick, and counts down the aim it left. */
	step(stick: Vector | undefined, seconds: number): void {
		let pointed = stick === undefined ? null : unit(stick, STICK);
		if (pointed !== null) [this.#stick, this.#left] = [pointed, AIM_LINGER];
		else if ((this.#left -= seconds) <= 0) this.#stick = null;
	}

	/** The way the stick points or has just pointed, or null when the character's front decides. */
	get stick(): Vector | null {
		return this.#stick;
	}
}

/** Where a spell is going, and the foe it was pulled toward, if any. */
export interface Target {
	direction: Vector;
	foe: Foe | null;
}

/**
 * Aims from a point: at the nearest foe within range and close to the direction, with nothing solid
 * between, or straight ahead without one. A foe to a side counts as further, so the one in front wins.
 */
export function aimAt(
	{ foes, from, room }: { room: Room; from: Vector; foes: ReadonlyArray<Foe> },
	{ front, range, stick }: { front: Vector; stick: Vector | null; range: number },
): Target {
	let direction = stick ?? unit(front) ?? { x: 0, y: 1 };
	let widest = Math.cos(stick === null ? AIM_ASSIST.front : AIM_ASSIST.stick);
	let found: Foe | null = null;
	let closest = Infinity;
	for (let foe of foes) {
		let distance = Math.hypot(foe.x - from.x, foe.y - from.y);
		let way = directionTo(from, foe);
		let ahead = way.x * direction.x + way.y * direction.y;
		if (distance > range || ahead < widest || distance / ahead >= closest) continue;
		if (!isClear(room, from, foe)) continue;
		[found, closest] = [foe, distance / ahead];
	}
	return { direction: found === null ? direction : directionTo(from, found), foe: found };
}

/** The furthest point in a direction, up to a distance, before something solid. */
export function pointAhead(room: Room, from: Vector, direction: Vector, distance: number): Vector {
	let point = { x: from.x, y: from.y };
	for (let gone = 4; gone <= distance; gone += 4) {
		let next = { x: from.x + direction.x * gone, y: from.y + direction.y * gone };
		if (isSolid(room, next.x, next.y)) break;
		point = next;
	}
	return point;
}
