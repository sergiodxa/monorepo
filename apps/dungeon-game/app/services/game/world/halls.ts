/**
 * The halls: a room of two screens by two on each floor with a safe zone, behind a door that only leads there. It is
 * added to a floor already made, from streams of its own, so everything else stays where the seed put it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Room, Side, Vector } from "../types";

import type { MaybeWorld } from "./geometry";
import type { RoomKind, StratumId, WorldProgress, WorldRoom } from "./types";

import { ROOMS } from "./balance";
import { carveDoor, HALL, isHall, isLair, isSanctuary, OPPOSITE, ROOM, SIDES } from "./geometry";
import { DRIFTS, HALLS, POOLS, THICKETS } from "./interiors";
import { canOpen, isTaken, placeBeside } from "./openings";
import { hasSafeZone } from "./strata";

/** The kinds of room a hall can hang from, besides the safe zone: the ones between the stairs, with room to spare. */
const HOSTS: ReadonlySet<RoomKind> = new Set<RoomKind>([
	"combat",
	"hazard",
	"nest",
	"champion",
	"quiet",
]);

/** Where a hall hangs from: a room, the side its door opens in, and the screen of the hall past that door. */
interface Hanging {
	host: MaybeWorld;
	side: Side;
	screen: Vector;
}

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

/** The walls and the pillars of a hall, with its door in a wall of one of its four screens. */
function tilesOf(quarter: ReadonlyArray<string>, side: Side, screen: Vector): string[] {
	let wall = "#".repeat(HALL.columns);
	return carveDoor(
		[wall, wall, wall, ...unfold(quarter).map((row) => `#${row}#`), wall],
		side,
		screen,
	);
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

/** The place of the upper left screen of a hall that hangs from a room. */
function placeOf({ host, screen, side }: Hanging): Vector {
	let { x, y } = placeBeside(host, side);
	return { x: x - screen.x, y: y - screen.y };
}

/** Whether the four screens of a hall are on places nobody has. */
function isFree(rooms: ReadonlyArray<Room>, hanging: Hanging): boolean {
	let { x, y } = placeOf(hanging);
	return QUARTERS.every(
		(quarter) => !isTaken(rooms, { x: x + quarter.x / ROOM.columns, y: y + quarter.y / ROOM.rows }),
	);
}

/** The screens of a hall with a wall on the side its door opens in. */
function screensOn(door: Side): Vector[] {
	return [0, 1].map((one) => {
		if (door === "up" || door === "down") return { x: one, y: door === "up" ? 0 : 1 };
		return { x: door === "left" ? 0 : 1, y: one };
	});
}

/** The ways a hall could hang from a room by one of its sides. */
function hangingsFrom(rooms: ReadonlyArray<MaybeWorld>, side: Side): Hanging[] {
	return rooms
		.filter((room) => HOSTS.has(room.world!.kind) && canOpen(room, side))
		.flatMap((host) => screensOn(OPPOSITE[side]).map((screen) => ({ host, side, screen })))
		.filter((hanging) => isFree(rooms, hanging));
}

/** Whether the hall of a floor is under its safe zone, as all of them were when the playthrough came to know it. */
export function hangsBelow({ hung }: Pick<WorldProgress, "hung">, floor: number): boolean {
	return floor <= (hung ?? Infinity);
}

/**
 * Where the hall of a floor hangs from: any room between the stairs with space beside it, the side first so all four
 * are as common as the floor lets them be. A few hang from the safe zone, and so does one with space nowhere else.
 */
function hangingOn(random: SeededRandom, rooms: ReadonlyArray<MaybeWorld>): Hanging | undefined {
	let below = random
		.shuffle(screensOn("up"))
		.map((screen): Hanging => ({ host: rooms[0]!, side: "down", screen }))
		.find((hanging) => isFree(rooms, hanging));
	if (below !== undefined && random.bool(ROOMS.hall.underSafe)) return below;
	for (let side of random.shuffle([...SIDES])) {
		let found = hangingsFrom(rooms, side);
		if (found.length > 0) return random.pick(found);
	}
	return below;
}

/**
 * Adds the hall of a floor that opens on a safe zone, as its last room. On the floors down to `hung` it is under the
 * way in, on the lowest row of the floor, where it was when the playthrough came to know them.
 */
export function addHall(
	seed: number,
	{ floor, world }: { floor: number; world: Pick<WorldProgress, "hung"> },
	rooms: MaybeWorld[],
): void {
	let way = rooms[0];
	if (!hasSafeZone(floor) || way?.world === undefined || way.doors.down !== undefined) return;
	let random = createRandom(seed).derive(`hall-${floor}`);
	let below: Hanging = {
		host: way,
		side: "down",
		screen: { x: random.int(0, HALL.across - 1), y: 0 },
	};
	let places = createRandom(seed).derive(`hall-door-${floor}`);
	let hanging = hangsBelow(world, floor) ? below : hangingOn(places, rooms);
	if (hanging === undefined) return;
	let { host, screen, side } = hanging;
	let tiles = tilesOf(random.pick(HALLS), OPPOSITE[side], screen);
	let id = rooms.length;
	let around = host.world!;
	host.doors = { ...host.doors, [side]: id };
	host.tiles = carveDoor(host.tiles, side);
	let hall: Room & WorldRoom = {
		id,
		at: placeOf(hanging),
		tiles,
		doors: { [OPPOSITE[side]]: host.id },
		depth: host.depth + 1,
		foes: [],
		fixtures: [],
		crystals: [],
		visited: false,
		world: {
			...around,
			kind: "hall",
			detail: null,
			ground: groundOf(tiles, around.rules, random),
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
