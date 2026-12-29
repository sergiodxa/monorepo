/**
 * The braziers of the Orc Fortress: where they stand in a room, and where their embers fall once a blow topples one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Facing, Vector } from "../../types";
import type { Laying } from "../style";

import { FACINGS } from "../../combat";
import { TILE } from "../../world/geometry";

/**
 * The braziers: how many a room has at least and at most and the pixels between two, how far around one nobody can
 * stand, how near a run or a roll topples it, the seconds before its first embers burn and between each patch and the
 * next, how many patches there are, how far apart and how wide, their power on the first floor, the seconds they leave
 * somebody burning for, and what they multiply on foes.
 */
export const BRAZIERS = {
	least: 2,
	most: 4,
	apart: 64,
	body: 9,
	near: 15,
	warning: 0.7,
	gap: 0.14,
	patches: 3,
	reach: 22,
	radius: 15,
	power: 1.2,
	burn: 1.5,
	foes: 1.5,
} as const;

/** The braziers of a room, by the place of their feet. */
export interface Braziers {
	things: ReadonlyArray<Vector>;
}

/** The ways one can fall, in the order the used ones are kept by. */
const WAYS = ["up", "right", "down", "left"] as const satisfies ReadonlyArray<Facing>;

/** Whether a tile of the free floor has more of it on its four sides, so nobody is ever shut in by what stands there. */
function isOpen(free: ReadonlyArray<string>, x: number, y: number): boolean {
	return [
		[0, 0],
		[1, 0],
		[-1, 0],
		[0, 1],
		[0, -1],
	].every(([across = 0, down = 0]) => free[y + down]?.[x + across] === ".");
}

/** Stands some braziers on the free floor of a room with space around, or none where fewer than the least fit. */
export function layBraziers({ free }: Laying, random: SeededRandom): Braziers | null {
	let places = free.flatMap((row, y) =>
		Array.from(row).flatMap((_, x): Vector[] =>
			isOpen(free, x, y) ? [{ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE + 3 }] : [],
		),
	);
	let most = random.int(BRAZIERS.least, BRAZIERS.most);
	let things: Vector[] = [];
	while (things.length < most && places.length > 0) {
		let next = random.pick(places);
		things.push(next);
		places = places.filter(({ x, y }) => Math.hypot(x - next.x, y - next.y) >= BRAZIERS.apart);
	}
	return things.length < BRAZIERS.least ? null : { things };
}

/** The number a toppled brazier is kept by, which also says which way it fell. */
export function toppledTo(index: number, way: Facing): number {
	return index * WAYS.length + WAYS.indexOf(way as (typeof WAYS)[number]);
}

/** The way a brazier fell, or null for one that still stands. */
export function fallOf(spent: ReadonlyArray<number>, index: number): Facing | null {
	let kept = spent.find((one) => Math.floor(one / WAYS.length) === index);
	return kept === undefined ? null : WAYS[kept % WAYS.length]!;
}

/** The seconds since each brazier of a room fell in this visit, by its number. */
const FALLEN = new WeakMap<Braziers, Map<number, number>>();

/** The seconds since each brazier fell, by its number, for the ones that did in this visit. */
export function fallenIn(laid: Braziers): Map<number, number> {
	let known = FALLEN.get(laid) ?? new Map<number, number>();
	FALLEN.set(laid, known);
	return known;
}

/** Where the embers of a brazier fall, from the nearest patch to the farthest. */
export function embersOf({ x, y }: Vector, way: Facing): Vector[] {
	let to = FACINGS[way];
	return Array.from({ length: BRAZIERS.patches }, (_, index) => {
		let far = BRAZIERS.reach * (index + 0.9);
		return { x: x + to.x * far, y: y + to.y * far };
	});
}
