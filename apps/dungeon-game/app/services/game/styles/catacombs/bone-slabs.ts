/**
 * The slabs of the catacombs with a skull carved on them: where they lie in a room, and the ribs that rise around one
 * some time after a foot or a blow sets it off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The slabs: the share of rooms with some, how close a foot has to be, the seconds they rattle for before the ribs
 * rise, how long the ribs stay up and how long the slab takes to be ready again, how far the ribs reach, their power on
 * the first floor and the seconds of stun they leave.
 */
export const BONE_SLABS = {
	chance: 0.85,
	foot: 8,
	rattles: 0.7,
	stays: 0.5,
	again: 3,
	radius: 22,
	power: 0.9,
	stun: 0.3,
} as const;

/** How many slabs a room has, and the tiles between two of them. */
const COUNT = { fewest: 3, most: 5, apart: 4 } as const;

/** The slabs of a room, by the place of each one. */
export interface BoneSlabs {
	things: ReadonlyArray<Vector>;
}

/** Lays some slabs over the free floor of a room, or null where too few of them fit. */
export function laySlabs({ free, ground }: Laying, random: SeededRandom): BoneSlabs | null {
	if (!random.bool(BONE_SLABS.chance)) return null;
	let places = free.flatMap((line, row) =>
		Array.from(line).flatMap((tile, column) =>
			tile === "." && ground[row]?.[column] === "." ? [{ column, row }] : [],
		),
	);
	let laid: { column: number; row: number }[] = [];
	let count = random.int(COUNT.fewest, COUNT.most);
	for (let { column, row } of random.shuffle(places)) {
		if (laid.length >= count) break;
		if (laid.every((one) => Math.hypot(one.column - column, one.row - row) >= COUNT.apart))
			laid.push({ column, row });
	}
	if (laid.length < COUNT.fewest) return null;
	let things = laid.map(({ column, row }) => ({
		x: (column + 0.5) * TILE,
		y: (row + 0.5) * TILE,
	}));
	return { things };
}

/** What a slab is doing: waiting, rattling before its ribs rise, with them up, or getting ready again. */
export type SlabState = "still" | "rattling" | "up" | "spent";

/** The seconds since each slab of a room was set off. */
const SET_OFF = new WeakMap<BoneSlabs, Map<number, number>>();

/** The seconds since each slab of a room was set off, by its number; a slab that waits is left out. */
export function slabsOf(laid: BoneSlabs): Map<number, number> {
	let known = SET_OFF.get(laid) ?? new Map<number, number>();
	SET_OFF.set(laid, known);
	return known;
}

/** What a slab of a room is doing now. */
export function slabState(laid: BoneSlabs, index: number): SlabState {
	let since = slabsOf(laid).get(index);
	if (since === undefined) return "still";
	if (since < BONE_SLABS.rattles) return "rattling";
	return since < BONE_SLABS.rattles + BONE_SLABS.stays ? "up" : "spent";
}
