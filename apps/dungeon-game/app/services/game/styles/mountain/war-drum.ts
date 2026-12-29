/**
 * The war drums of the mountain: where one stands in a room, and how long ago somebody made it sound. A blow of anybody
 * does, and its beat runs over the floor as a ring that throws back everyone it reaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The drums: the share of rooms with one, how wide its body is, how near a blow has to pass, the seconds its skin shakes
 * before the beat leaves, the ones the beat takes to run its whole way, how far that is, the seconds until it can sound
 * again, its power on the first floor, the pixels it throws the character back and the seconds it stuns for.
 */
export const DRUMS = {
	chance: 0.85,
	solid: 13,
	reach: 16,
	shakes: 0.45,
	runs: 0.65,
	radius: 92,
	again: 4,
	power: 0.55,
	push: 40,
	stun: 0.7,
} as const;

/** The drum of a room, as the only thing of its detail. */
export interface Drums {
	things: ReadonlyArray<Vector>;
}

/** Whether the eight tiles around one are free too, so nobody has to squeeze past a drum. */
function hasRoom(free: ReadonlyArray<string>, column: number, row: number): boolean {
	return [-1, 0, 1].every((down) =>
		[-1, 0, 1].every((right) => free[row + down]?.[column + right] === "."),
	);
}

/** Stands a drum where there is room around it, or null where there is none. */
export function standDrum({ free, ground }: Laying, random: SeededRandom): Drums | null {
	if (!random.bool(DRUMS.chance)) return null;
	let places = free.flatMap((line, row) =>
		Array.from(line).flatMap((_, column) =>
			hasRoom(free, column, row) && ground[row]?.[column] === "."
				? [{ x: (column + 0.5) * TILE, y: (row + 0.7) * TILE }]
				: [],
		),
	);
	let [place] = random.shuffle(places);
	return place === undefined ? null : { things: [place] };
}

/** The beat of a drum: the seconds since it was struck, and whom it has already thrown back. */
export interface Beat {
	since: number;
	reached: Set<object>;
}

/** The beat of each drum of a room that has sounded in this visit, by its number. */
const BEATS = new WeakMap<Drums, Map<number, Beat>>();

/** The beats of a room; a drum that is ready has none. */
export function beatsOf(laid: Drums): Map<number, Beat> {
	let known = BEATS.get(laid) ?? new Map<number, Beat>();
	BEATS.set(laid, known);
	return known;
}

/** How far the ring of a beat has run, or null while the skin still shakes and once it is over. */
export function ringOf({ since }: Beat): number | null {
	let run = (since - DRUMS.shakes) / DRUMS.runs;
	return run < 0 || run > 1 ? null : run * DRUMS.radius;
}
