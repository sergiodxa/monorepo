/**
 * The briars of the Wild Garden: lines of thorns that sleep between two stumps and rise by the clock of the room,
 * after their buds open, so their way is always known before they hurt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The briars: the seconds from one rise to the next, how long the buds warn before each and how long the thorns stay
 * up, how thick they are in pixels, how many a room can have, and what they do to whoever touches them.
 */
export const BRIARS = {
	every: 6.5,
	first: 2.6,
	warning: 1.2,
	stays: 1.7,
	thick: 7,
	most: 2,
	apart: 48,
	power: 0.9,
	slows: 1.6,
	chance: 0.85,
	long: { least: 3, most: 5 },
} as const;

/** One line of thorns, from the middle of a stump to the middle of the other. */
export interface Briar {
	from: Vector;
	to: Vector;
	/** The seconds its clock is behind that of the room. */
	late: number;
}

/** The briars of a room. */
export interface Briars {
	lines: ReadonlyArray<Briar>;
}

/** What a line is doing: asleep on the floor, with its buds opening, or up. */
export type BriarState =
	| { kind: "asleep" }
	/** How much of the warning is over, from 0 to 1. */
	| { kind: "budding"; share: number }
	/** How much of its time up is over, from 0 to 1, and which rise it is. */
	| { kind: "up"; share: number; rise: number };

/** The middle of a tile. */
function middleOf(column: number, row: number): Vector {
	return { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
}

/** How near the middles of two lines are. */
function distanceOf(one: Briar, other: Briar): number {
	let x = one.from.x + one.to.x - other.from.x - other.to.x;
	let y = one.from.y + one.to.y - other.from.y - other.to.y;
	return Math.hypot(x, y) / 2;
}

/** Every place of a room where a line fits with its two stumps on free floor. */
function placesIn(free: ReadonlyArray<string>): Omit<Briar, "late">[] {
	let isFree = (column: number, row: number) => free[row]?.[column] === ".";
	let places: Omit<Briar, "late">[] = [];
	for (let row = 0; row < free.length; row++) {
		for (let column = 0; column < free[row]!.length; column++) {
			for (let [x, y] of [
				[1, 0],
				[0, 1],
			] as const) {
				let long = 0;
				while (long < BRIARS.long.most && isFree(column + x * long, row + y * long)) long++;
				if (long < BRIARS.long.least) continue;
				let end = middleOf(column + x * (long - 1), row + y * (long - 1));
				places.push({ from: middleOf(column, row), to: end });
			}
		}
	}
	return places;
}

/** Lays one or two lines away from each other, each at a moment of its own. */
export function layBriars({ free }: Laying, random: SeededRandom): Briars | null {
	if (!random.bool(BRIARS.chance)) return null;
	let count = random.int(1, BRIARS.most);
	let lines: Briar[] = [];
	for (let place of random.shuffle(placesIn(free))) {
		if (lines.length === count) break;
		let line = { ...place, late: lines.length * (BRIARS.every / 2) };
		if (lines.every((other) => distanceOf(other, line) >= BRIARS.apart)) lines.push(line);
	}
	return lines.length === 0 ? null : { lines };
}

/** What a line does some seconds after the character came into the room. */
export function briarAt({ late }: Briar, time: number): BriarState {
	let since = time - BRIARS.first - late;
	let rise = Math.floor((since + BRIARS.warning) / BRIARS.every);
	if (rise < 0) return { kind: "asleep" };
	let gone = since - rise * BRIARS.every;
	if (gone < 0) return { kind: "budding", share: 1 + gone / BRIARS.warning };
	if (gone > BRIARS.stays) return { kind: "asleep" };
	return { kind: "up", share: gone / BRIARS.stays, rise };
}

/** Whether somebody stands on a line. */
export function isOnBriar({ from, to }: Briar, { x, y }: Vector): boolean {
	let [wide, tall] = [to.x - from.x, to.y - from.y];
	let along = ((x - from.x) * wide + (y - from.y) * tall) / (wide ** 2 + tall ** 2);
	let share = Math.min(1, Math.max(0, along));
	return Math.hypot(x - from.x - wide * share, y - from.y - tall * share) <= BRIARS.thick;
}
