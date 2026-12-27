/**
 * The webs on the floor of The Loom: where they hang between the free places of a room, and what holds whoever
 * walks into one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The webs: the share of rooms with some, how far each one reaches, the share of the speed left inside, and, for one
 * that catches fire, the seconds until it flares up, how hard it hits, the share a foe takes and the seconds of fire.
 */
export const WEBS = {
	chance: 0.85,
	radius: 21,
	speed: 0.5,
	flares: 0.45,
	power: 0.8,
	foes: 1,
	burn: 1.5,
} as const;

/** How many webs a room has, and how close two of them may be, in tiles. */
const HANGING = { fewest: 4, most: 6, apart: 2.2, far: 2.4 } as const;

/** The webs of a room, by their middles. Their numbers are what the room keeps of the cut ones. */
export interface Webs {
	things: ReadonlyArray<Vector>;
}

/** The web a point is inside of, by its number, leaving out the ones already cut; -1 outside of all. */
export function webAt({ things }: Webs, { x, y }: Vector, spent: ReadonlyArray<number>): number {
	return things.findIndex(
		(web, index) => !spent.includes(index) && Math.hypot(web.x - x, web.y - y) <= WEBS.radius,
	);
}

/** Hangs some webs over the free floor of a room, each close enough to another for fire to jump. */
export function hangWebs({ free, ground }: Laying, random: SeededRandom): Webs | null {
	if (!random.bool(WEBS.chance)) return null;
	let isFree = (column: number, row: number) =>
		free[row]?.[column] === "." && ground[row]?.[column] === ".";
	let places = free.flatMap((line, row) =>
		Array.from(line).flatMap((_tile, column) => (isFree(column, row) ? [{ column, row }] : [])),
	);
	let count = random.int(HANGING.fewest, HANGING.most);
	let hung: { column: number; row: number }[] = [];
	for (let place of random.shuffle(places)) {
		if (hung.length >= count) break;
		let gaps = hung.map(({ column, row }) => Math.hypot(column - place.column, row - place.row));
		let isApart = gaps.every((gap) => gap >= HANGING.apart);
		let isPaired = hung.length % 2 === 0 || gaps.some((gap) => gap <= HANGING.far);
		if (isApart && isPaired) hung.push(place);
	}
	let things = hung.map(({ column, row }) => ({
		x: (column + 0.5) * TILE,
		y: (row + 0.5) * TILE,
	}));
	return things.length === 0 ? null : { things };
}
