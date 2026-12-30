/**
 * The halls: a room of two screens by two under the safe zone of a floor, whose near wall opens to it. It is
 * added to a floor already made, from a stream of its own, so everything else stays where the seed put it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Room } from "../types";

import type { MaybeWorld } from "./geometry";
import type { StratumId, WorldRoom } from "./types";

import { HALL, isHall, isLair, isSanctuary, ROOM } from "./geometry";
import { DRIFTS, HALLS, POOLS, THICKETS } from "./interiors";
import { hasSafeZone } from "./strata";

/** The columns the door between a safe zone and its hall opens in a room of one screen. */
const DOOR_COLUMNS = [9, 10] as const;

/** The tiles between two patterns of ground in a hall, across and down: one over each of its screens. */
const QUARTERS = [
	{ x: 0, y: 0 },
	{ x: ROOM.columns, y: 0 },
	{ x: 0, y: ROOM.rows },
	{ x: ROOM.columns, y: ROOM.rows },
] as const;

/** What covers the ground of a hall in each stratum; caves and forges leave it bare. */
const COVERS: Readonly<Partial<Record<StratumId, ReadonlyArray<ReadonlyArray<string>>>>> = {
	forest: THICKETS,
	ruins: POOLS,
	frozen: DRIFTS,
};

/** The signs of the grounds that would hurt a crowd or keep it apart, and what is there instead in a hall. */
const TAMED: Readonly<Record<string, string>> = { w: "~", l: ".", "%": '"' };

/** The rooms a floor had before its hall, its sanctuary and the lair, which is what everything the seed chose is chosen from. */
export function withoutHall<R extends MaybeWorld>(rooms: ReadonlyArray<R>): R[] {
	return rooms.filter((room) => !isHall(room) && !isSanctuary(room) && !isLair(room));
}

/** A quarter of a hall, mirrored into the other three. */
function unfold(quarter: ReadonlyArray<string>): string[] {
	let upper = quarter.map((row) => row + Array.from(row).reverse().join(""));
	return [...upper, ...[...upper].reverse()];
}

/** The walls and the pillars of a hall, with its door in the far wall over one of its two screens. */
function tilesOf(quarter: ReadonlyArray<string>, screen: number): string[] {
	let wall = "#".repeat(HALL.columns);
	let doors = DOOR_COLUMNS.map((column) => column + screen * ROOM.columns);
	let far = Array.from(wall, (sign, column) => (doors.includes(column as 9) ? "." : sign)).join("");
	return [far, far, far, ...unfold(quarter).map((row) => `#${row}#`), wall];
}

/** The ground of a hall: what its stratum has, over some of its quarters, with nothing that hurts. */
function groundOf(
	tiles: ReadonlyArray<string>,
	rules: ReadonlyArray<StratumId>,
	random: SeededRandom,
): string[] {
	let rows = tiles.map((row) => Array.from(row, () => "."));
	for (let quarter of QUARTERS) {
		let patterns = rules.flatMap((rule) => COVERS[rule] ?? []);
		if (!random.bool(0.7) || patterns.length === 0) continue;
		for (let [y, line] of random.pick(patterns).entries()) {
			for (let [x, sign] of Array.from(line).entries()) {
				let [column, row] = [quarter.x + x + 1, quarter.y + y + 3];
				if (tiles[row]?.[column] === ".") rows[row]![column] = TAMED[sign] ?? sign;
			}
		}
	}
	return rows.map((row) => row.join(""));
}

/** Opens the near wall of a room of one screen. */
function openBelow(tiles: ReadonlyArray<string>): string[] {
	return tiles.map((line, row) =>
		row === ROOM.rows - 1
			? Array.from(line, (sign, column) => (DOOR_COLUMNS.includes(column as 9) ? "." : sign)).join(
					"",
				)
			: line,
	);
}

/**
 * Adds the hall of a floor that opens on a safe zone, as its last room, under the way in. That room is on the
 * lowest row of the floor, so the two rows under it are always free.
 */
export function addHall(seed: number, floor: number, rooms: MaybeWorld[]): void {
	let way = rooms[0];
	if (!hasSafeZone(floor) || way?.world === undefined || way.doors.down !== undefined) return;
	let random = createRandom(seed).derive(`hall-${floor}`);
	let screen = random.int(0, HALL.across - 1);
	let tiles = tilesOf(random.pick(HALLS), screen);
	let id = rooms.length;
	way.doors = { ...way.doors, down: id };
	way.tiles = openBelow(way.tiles);
	let hall: Room & WorldRoom = {
		id,
		at: { x: way.at.x - screen, y: way.at.y + 1 },
		tiles,
		doors: { up: way.id },
		depth: way.depth + 1,
		foes: [],
		fixtures: [],
		crystals: [],
		visited: false,
		world: {
			...way.world,
			kind: "hall",
			detail: null,
			ground: groundOf(tiles, way.world.rules, random),
			slits: [],
			fixtures: [],
			veins: [],
			shut: false,
			boss: null,
			guardian: null,
			buildings: [],
		},
	};
	delete hall.world.bed;
	rooms.push(hall);
}
