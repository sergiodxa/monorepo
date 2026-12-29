/**
 * The heads of stone snakes in the side walls of the temple: where each one is, and when its eyes light up and it spits
 * venom along its row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The heads: the share of rooms with some, the seconds between two spits of the same one, the ones its eyes are lit for
 * before it, how many drops each spit has and the seconds between two, how fast they fly in pixels each second, their
 * power on the first floor and the seconds of poison they leave.
 */
export const STONE_HEADS = {
	chance: 0.85,
	every: 5,
	warns: 1,
	drops: 3,
	gap: 0.12,
	speed: 190,
	power: 0.8,
	poison: 2.5,
} as const;

/** The most heads of a room, the rows between two, and the fewest tiles one needs clear in front. */
const ROWS = { most: 3, apart: 2, clear: 6 } as const;

/** The tiles a head may spit over: floor, and the things of the floor nobody uses. */
const SOLID = new Set(["#", "o"]);

/** A head: the point of the wall its venom leaves from, where it spits, and the seconds before its first one. */
export interface StoneHead extends Vector {
	/** 1 to the right, from the left wall; -1 to the left. */
	towards: 1 | -1;
	waits: number;
}

/** The heads of a room. */
export interface StoneHeads {
	things: ReadonlyArray<StoneHead>;
}

/** Whether a row can be spat along from a wall: a long stretch of free floor before anything solid. */
function isClearRow({ free, tiles }: Laying, row: number, towards: 1 | -1): boolean {
	let line = tiles[row]!;
	let first = towards === 1 ? 1 : line.length - 2;
	let wall = first - towards;
	if (line[wall] !== "#" || tiles[row - 1]?.[wall] !== "#" || tiles[row + 1]?.[wall] !== "#")
		return false;
	for (let far = 0; ; far++) {
		let column = first + far * towards;
		if (SOLID.has(line[column] ?? "#")) return far >= ROWS.clear;
		if (free[row]?.[column] !== "." && far > 0) return false;
	}
}

/** Puts some heads on the side walls of a room; one with arrow slits in its walls has none. */
export function layHeads(room: Laying, random: SeededRandom): StoneHeads | null {
	if (room.kind === "hazard" || !random.bool(STONE_HEADS.chance)) return null;
	let places = room.tiles.flatMap((line, row) =>
		([1, -1] as const).flatMap((towards) =>
			isClearRow(room, row, towards)
				? [{ row, towards, x: towards === 1 ? TILE : (line.length - 1) * TILE }]
				: [],
		),
	);
	let laid: (typeof places)[number][] = [];
	for (let place of random.shuffle(places)) {
		if (laid.length >= ROWS.most) break;
		if (laid.every(({ row }) => Math.abs(row - place.row) >= ROWS.apart)) laid.push(place);
	}
	if (laid.length === 0) return null;
	let things = laid.map(({ row, towards, x }, index) => ({
		x,
		y: (row + 0.5) * TILE,
		towards,
		waits: STONE_HEADS.warns + (index * STONE_HEADS.every) / laid.length,
	}));
	return { things };
}

/** When the heads of each room woke up, by its clock; they sleep while no foe is after somebody. */
const WOKE = new WeakMap<StoneHeads, number>();

/** Wakes the heads of a room at a moment of its clock, or has them sleep again. */
export function rouseHeads(laid: StoneHeads, clock: number, isFight: boolean): void {
	if (!isFight) WOKE.delete(laid);
	else if (!WOKE.has(laid)) WOKE.set(laid, clock);
}

/** The seconds since a head began its turn, which spits when they are zero; negative before its first one, null asleep. */
function turnOf(laid: StoneHeads, index: number, clock: number): number | null {
	let woke = WOKE.get(laid);
	if (woke === undefined) return null;
	let passed = clock - woke - laid.things[index]!.waits;
	return passed < 0 ? passed : passed % STONE_HEADS.every;
}

/** How near a head is to spitting, from 0 to 1, while its eyes are lit; null while they are dark. */
export function lightOf(laid: StoneHeads, index: number, clock: number): number | null {
	let turn = turnOf(laid, index, clock);
	if (turn === null) return null;
	let left = turn < 0 ? -turn : STONE_HEADS.every - turn;
	return left > STONE_HEADS.warns ? null : 1 - left / STONE_HEADS.warns;
}

/** How many drops a head has spat of its turn at a moment. */
function spatBy(laid: StoneHeads, index: number, clock: number): number {
	let turn = turnOf(laid, index, clock);
	if (turn === null || turn < 0) return 0;
	return Math.min(STONE_HEADS.drops, 1 + Math.floor(turn / STONE_HEADS.gap));
}

/** The heads that spit a drop between two moments of the clock of their room, and whether it is the first of a turn. */
export function spitsBetween(
	laid: StoneHeads,
	from: number,
	to: number,
): Array<{ head: StoneHead; isFirst: boolean }> {
	return laid.things.flatMap((head, index) => {
		let [before, after] = [spatBy(laid, index, from), spatBy(laid, index, to)];
		let isNew = after > before || (after > 0 && after < before);
		return isNew ? [{ head, isFirst: after === 1 }] : [];
	});
}
