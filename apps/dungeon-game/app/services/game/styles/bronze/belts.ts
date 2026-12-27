/**
 * The belts of the City of Bronze: where they run in a room and the way each one goes. They never stop nor
 * turn back, so what a player learns on coming in stays true.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/** The belts: how fast they carry, in pixels each second, how often a room has one and a second one, and their tiles. */
export const BELT = { speed: 26, chance: 0.9, second: 0.65, least: 5, most: 11, apart: 3 } as const;

/** A belt over a line of tiles. */
export interface Belt {
	/** Whether it goes across the room or down it. */
	along: "x" | "y";
	/** The row or the column it takes. */
	line: number;
	/** Its first tile and its last. */
	from: number;
	to: number;
	/** Whether it carries toward its last tile, or toward its first. */
	way: 1 | -1;
}

/** The belts of a room. */
export interface Belts {
	belts: ReadonlyArray<Belt>;
}

/** Where a belt can go: a free stretch of a row or of a column. */
type Stretch = Omit<Belt, "way">;

/** The free stretches of a line of tiles that are long enough. */
function stretchesOf(tiles: string, along: Belt["along"], line: number): Stretch[] {
	return Array.from(tiles.matchAll(/\.+/g)).flatMap(({ 0: run, index }): Stretch[] =>
		run.length < BELT.least ? [] : [{ along, line, from: index, to: index + run.length - 1 }],
	);
}

/** Cuts a stretch to a length a belt can have, somewhere along it. */
function cut(stretch: Stretch, random: SeededRandom): Stretch {
	let long = stretch.to - stretch.from + 1;
	let kept = random.int(BELT.least, Math.min(BELT.most, long));
	let from = stretch.from + random.int(0, long - kept);
	return { ...stretch, from, to: from + kept - 1 };
}

/** Lays one belt or two in the free floor of a room; two go along each other, and opposite ways. */
export function layBelts({ free }: Laying, random: SeededRandom): Belts | null {
	if (!random.bool(BELT.chance)) return null;
	let across = free.flatMap((row, line) => stretchesOf(row, "x", line));
	let down = Array.from(free[0]!).flatMap((_, line) =>
		stretchesOf(free.map((row) => row[line]).join(""), "y", line),
	);
	let places = [...across, ...down];
	if (places.length === 0) return null;
	let first = cut(random.pick(places), random);
	let way: Belt["way"] = random.bool(0.5) ? 1 : -1;
	let belts: Belt[] = [{ ...first, way }];
	let beside = places.filter(
		({ along, line }) => along === first.along && Math.abs(line - first.line) >= BELT.apart,
	);
	if (beside.length > 0 && random.bool(BELT.second))
		belts.push({ ...cut(random.pick(beside), random), way: way === 1 ? -1 : 1 });
	return { belts };
}

/** The belt under a point, or null. */
export function beltAt({ belts }: Belts, { x, y }: Vector): Belt | null {
	let [column, row] = [Math.floor(x / TILE), Math.floor(y / TILE)];
	let under = belts.find(({ along, from, line, to }) => {
		let [across, far] = along === "x" ? [row, column] : [column, row];
		return across === line && far >= from && far <= to;
	});
	return under ?? null;
}
