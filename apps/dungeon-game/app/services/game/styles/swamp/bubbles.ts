/**
 * The bubbles of gas of the Swamp: where the mud lets them out, how they grow and drift, and when each one bursts. All of
 * it follows the clock of the room, so they can be read and walked around.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The bubbles: the share of rooms with some, the least and the most holes they come out of, the seconds between two of
 * the same hole, the ones each lives, the last of them in which it trembles, how fast it drifts in pixels each second,
 * how far it bursts, its power on the first floor, the seconds of poison it leaves, and the ones it takes to burst once
 * somebody hits it.
 */
export const BUBBLES = {
	chance: 0.85,
	few: 3,
	many: 5,
	every: 5.6,
	lives: 4,
	trembles: 0.9,
	drifts: 11,
	radius: 21,
	power: 0.5,
	poison: 2.5,
	hit: 0.4,
} as const;

/** The tiles between two holes, and the seconds a bubble takes to be large enough for a blow to reach it. */
const SPREAD = { apart: 4, grows: 0.7 } as const;

/** The ways a bubble can drift, in tiles. */
const WAYS = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1],
] as const;

/** A hole of the mud: its place, the way its bubbles drift and the seconds before its first one. */
export interface Vent extends Vector {
	way: Vector;
	waits: number;
}

/** The holes of a room. */
export interface Vents {
	things: ReadonlyArray<Vent>;
}

/** Opens some holes on the free floor of a room, or none where too few fit. */
export function layVents({ free }: Laying, random: SeededRandom): Vents | null {
	if (!random.bool(BUBBLES.chance)) return null;
	let isFree = (column: number, row: number) => free[row]?.[column] === ".";
	let places = free.flatMap((line, row) =>
		Array.from(line).flatMap((_, column) => {
			let ways = WAYS.filter(([x, y]) =>
				[0, 1, 2, 3].every((far) => isFree(column + x * far, row + y * far)),
			);
			return ways.length === 0 ? [] : [{ column, row, ways }];
		}),
	);
	let count = random.int(BUBBLES.few, BUBBLES.many);
	let things: Vent[] = [];
	for (let { column, row, ways } of random.shuffle(places)) {
		if (things.length >= count) break;
		let at = { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
		if (things.some(({ x, y }) => Math.hypot(x - at.x, y - at.y) < SPREAD.apart * TILE)) continue;
		let [x, y] = random.pick(ways);
		things.push({ ...at, way: { x, y }, waits: (things.length * BUBBLES.every) / count });
	}
	return things.length < BUBBLES.few ? null : { things };
}

/** A bubble in the air: its number in its hole, its place, and the seconds since it came out and until it bursts. */
export interface Bubble extends Vector {
	turn: number;
	age: number;
	left: number;
}

/** The last bubble of each hole that somebody hit, and its age when it bursts for it. */
const HIT = new WeakMap<Vents, Map<number, { turn: number; at: number }>>();

/** The bubble of a hole at a moment of the clock of its room, or null between two of them. */
export function bubbleAt(laid: Vents, index: number, clock: number): Bubble | null {
	let vent = laid.things[index]!;
	let passed = clock - vent.waits;
	if (passed < 0) return null;
	let turn = Math.floor(passed / BUBBLES.every);
	let age = passed - turn * BUBBLES.every;
	let hit = HIT.get(laid)?.get(index);
	let bursts = hit?.turn === turn ? hit.at : BUBBLES.lives;
	if (age >= bursts) return null;
	let far = age * BUBBLES.drifts;
	return {
		x: vent.x + vent.way.x * far,
		y: vent.y + vent.way.y * far,
		turn,
		age,
		left: bursts - age,
	};
}

/** Whether a bubble is about to burst. */
export function isTrembling({ left }: Bubble): boolean {
	return left <= BUBBLES.trembles;
}

/** Has the bubbles a blow covers burst early, with a moment to step away from them. */
export function hitBubbles(laid: Vents, clock: number, covers: (at: Vector) => boolean): void {
	let known = HIT.get(laid) ?? new Map<number, { turn: number; at: number }>();
	HIT.set(laid, known);
	for (let index of laid.things.keys()) {
		let bubble = bubbleAt(laid, index, clock);
		if (bubble === null || bubble.age < SPREAD.grows || bubble.left <= BUBBLES.hit) continue;
		if (covers(bubble)) known.set(index, { turn: bubble.turn, at: bubble.age + BUBBLES.hit });
	}
}

/** The places where a bubble bursts between two moments of the clock. */
export function burstsBetween(laid: Vents, from: number, to: number): Vector[] {
	return Array.from(laid.things.keys()).flatMap((index) => {
		let before = bubbleAt(laid, index, from);
		return before !== null && before.left <= to - from ? [{ x: before.x, y: before.y }] : [];
	});
}

/** Where the last bubble of a hole burst and the seconds since then, or null while there is one or before the first. */
export function burstOf(
	laid: Vents,
	index: number,
	clock: number,
): (Vector & { since: number }) | null {
	let vent = laid.things[index]!;
	let passed = clock - vent.waits;
	if (passed < 0) return null;
	let turn = Math.floor(passed / BUBBLES.every);
	let hit = HIT.get(laid)?.get(index);
	let bursts = hit?.turn === turn ? hit.at : BUBBLES.lives;
	let since = passed - turn * BUBBLES.every - bursts;
	if (since < 0) return null;
	let far = bursts * BUBBLES.drifts;
	return { x: vent.x + vent.way.x * far, y: vent.y + vent.way.y * far, since };
}
