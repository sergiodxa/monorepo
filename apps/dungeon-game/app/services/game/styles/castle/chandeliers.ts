/**
 * The chandeliers of the castle: where they hang in a room, and what each one is doing since somebody walked under it.
 * One that has fallen stays on the floor for the rest of the trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The chandeliers: the share of rooms with some, how near its middle somebody has to walk, the seconds it creaks for
 * before it lets go and the ones it takes to fall, how far it reaches, its power on the first floor and its stun.
 */
export const CHANDELIERS = {
	chance: 0.9,
	under: 13,
	creaks: 0.85,
	falls: 0.2,
	radius: 25,
	power: 1.5,
	stun: 0.8,
} as const;

/** How many hang in a room, and the tiles between two of them. */
const COUNT = { fewest: 1, most: 3, apart: 5 } as const;

/** The chandeliers of a room, each by the place of the floor under it. */
export interface Chandeliers {
	things: ReadonlyArray<Vector>;
}

/** Hangs some over the free floor of a room, or null where there is no place for any. */
export function hangChandeliers(
	{ free, ground }: Laying,
	random: SeededRandom,
): Chandeliers | null {
	if (!random.bool(CHANDELIERS.chance)) return null;
	let places = free.flatMap((line, row) =>
		Array.from(line).flatMap((tile, column) =>
			tile === "." && ground[row]?.[column] === "." ? [{ column, row }] : [],
		),
	);
	let hung: { column: number; row: number }[] = [];
	let count = random.int(COUNT.fewest, COUNT.most);
	for (let { column, row } of random.shuffle(places)) {
		if (hung.length >= count) break;
		if (hung.every((one) => Math.hypot(one.column - column, one.row - row) >= COUNT.apart))
			hung.push({ column, row });
	}
	if (hung.length === 0) return null;
	return { things: hung.map(({ column, row }) => middleOf(column, row)) };
}

/** The middle of a tile. */
function middleOf(column: number, row: number): Vector {
	return { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
}

/** What a chandelier is doing: hanging, about to let go, on its way down, or broken on the floor. */
export type ChandelierState = "hung" | "creaking" | "falling" | "broken";

/** The seconds since each chandelier of a room began to creak. */
const LOOSE = new WeakMap<Chandeliers, Map<number, number>>();

/** The seconds since each chandelier began to creak, by its number, for the ones that did in this visit. */
export function looseIn(laid: Chandeliers): Map<number, number> {
	let known = LOOSE.get(laid) ?? new Map<number, number>();
	LOOSE.set(laid, known);
	return known;
}

/** What a chandelier is doing now, by its number and the ones already used on this trip. */
export function chandelierState(
	laid: Chandeliers,
	spent: ReadonlyArray<number>,
	index: number,
): ChandelierState {
	let since = looseIn(laid).get(index);
	if (since === undefined) return spent.includes(index) ? "broken" : "hung";
	if (since < CHANDELIERS.creaks) return "creaking";
	return since < CHANDELIERS.creaks + CHANDELIERS.falls ? "falling" : "broken";
}
