/**
 * The lair of Tiamat: a room of two screens by two under the stairs of Fafnir, with no door of its own. It is the last
 * room of its floor, so the number of every other stays the one it had, and a sealed door in the wall leads down to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Progress, Room } from "../types";
import type { MaybeWorld } from "../world/geometry";
import type { RoomWorld, WorldFixture, WorldProgress, WorldRoom } from "../world/types";

import { FIRST_GUARDED } from "../foes/guards";
import { findEquipment } from "../loot";
import { takenIn } from "../named/having";
import { leaveGems, leaveItem } from "../pack";
import { endOf } from "../world/dungeon";
import { isLair, sizeOf, TILE, WALL_FOOT } from "../world/geometry";

import { CIRCLE, DOOR, LAIR_SIZE, PRIZE, RETURNS, STAIRS } from "./balance";
import { isHead } from "./kinds";
import { depthOf, hasKey, lairFloor, sealsLeft, sealsOf } from "./seals";

/** Where the lair is on the grid of its floor: far from every room, since nobody walks to it. */
const APART = { x: -64, y: -64 } as const;

/** The columns and crystals of salt of the lair, all at its sides, so the middle is hers. */
const COLUMNS: ReadonlyArray<readonly [column: number, row: number]> = [
	[3, 8],
	[36, 8],
	[4, 7],
	[35, 7],
	[5, 13],
	[34, 13],
	[2, 14],
	[37, 13],
	[6, 14],
	[33, 14],
	[4, 19],
	[35, 19],
	[3, 20],
	[36, 20],
	[9, 20],
	[30, 20],
];

/** The walls of the lair and what stands in it. */
const TILES: ReadonlyArray<string> = Array.from({ length: LAIR_SIZE.rows }, (_, row) =>
	Array.from({ length: LAIR_SIZE.columns }, (_, column) => {
		if (row < 3 || row === LAIR_SIZE.rows - 1 || column === 0 || column === LAIR_SIZE.columns - 1)
			return "#";
		return COLUMNS.some(([x, y]) => x === column && y === row) ? "o" : ".";
	}).join(""),
);

/** The room of the lair, with its circle and nobody in it. */
function lairOf(host: WorldRoom, id: number): WorldRoom {
	let world: RoomWorld = {
		...host.world,
		kind: "lair",
		detail: null,
		ground: TILES.map((row) => ".".repeat(row.length)),
		slits: [],
		fixtures: [{ kind: "circle", x: CIRCLE.x, y: CIRCLE.y }],
		veins: [],
		shut: false,
		boss: null,
		guardian: null,
		buildings: [],
	};
	delete world.bed;
	return {
		id,
		at: { ...APART },
		tiles: [...TILES],
		doors: {},
		depth: host.depth + 1,
		foes: [],
		fixtures: [{ kind: "lair-stairs", x: STAIRS.x, y: STAIRS.y }],
		crystals: [],
		visited: false,
		world,
	};
}

/** The door of the lair in the far wall of a room, beside its middle when another door already opens there. */
function doorIn(room: Room): WorldFixture {
	let middle = (sizeOf(room).columns * TILE) / 2;
	return {
		kind: "lair-door",
		x: room.doors.up === undefined ? middle : middle - DOOR.aside,
		y: WALL_FOOT,
	};
}

/** Adds the lair to the floor that has it, and its door once the character has the key to see it. */
export function addLair(
	seed: number,
	{ floor, world }: { floor: number; world: WorldProgress },
	rooms: MaybeWorld[],
): void {
	if (floor < FIRST_GUARDED || lairFloor(seed, world) !== floor) return;
	let host = rooms[endOf(rooms)];
	if (host?.world?.kind !== "boss") return;
	rooms.push(lairOf(host as WorldRoom, rooms.length));
	if (hasKey(seed, world)) host.world.fixtures.push(doorIn(host));
}

/** Leaves her circle dark for the days she sleeps after she falls. */
export function darkenLair({ day, world }: Progress, rooms: ReadonlyArray<Room>): void {
	let { tiamat } = world;
	if (tiamat === null || day - tiamat.day >= RETURNS) return;
	let circle = rooms.find(isLair)?.world?.fixtures.find(({ kind }) => kind === "circle");
	if (circle !== undefined) circle.used = true;
}

/** Leaves what Tiamat gives once her last head falls, and remembers the day. */
export function noteTiamat(game: Game, foe: Foe): void {
	let { progress, room, seed } = game;
	if (!isHead(foe.species) || room.tiamat?.stage !== "falls") return;
	let { day, world } = progress;
	let times = world.tiamat?.times ?? 0;
	let { gems, least, luck } = PRIZE;
	let level = depthOf(seed, world);
	let making = { level, luck, least, isNew: true, taken: takenIn(game) };
	leaveItem(game, findEquipment(seed, progress, making), foe);
	leaveGems(game, times === 0 ? gems.first : gems.again, foe);
	progress.world = { ...world, tiamat: { day, times: times + 1 } };
}

/** The door of the lair on a floor, or undefined while it does not show. */
export function doorOf({ world }: Room): WorldFixture | undefined {
	return world?.fixtures.find(({ kind }) => kind === "lair-door");
}

/** Leaves the door of the lair open, with its stairs behind. */
function open(room: Room, door: WorldFixture): void {
	if (door.used === true) return;
	door.used = true;
	room.fixtures.push({ kind: "lair-stairs", x: door.x, y: door.y });
}

/** Opens the door with the key once every seal is lit; until then it only tells how many are left. */
export function touchDoor(game: Game, door: WorldFixture): void {
	let { progress, room, seed } = game;
	if (sealsLeft(seed, progress.world) > 0) {
		game.emit("lair-shut", door);
		return;
	}
	open(room, door);
	game.emit("lair-open", door);
}

/** Where the stairs of the lair lead from the room the character is in, or null on a floor without them. */
export function beyondStairs({
	room,
	rooms,
}: Pick<Game, "room" | "rooms">): { door: WorldFixture; host: Room; lair: Room } | null {
	let lair = rooms.find(isLair);
	let host = rooms[endOf(rooms)];
	let door = host === undefined ? undefined : doorOf(host);
	if (lair === undefined || host === undefined || door === undefined) return null;
	if (room === lair) open(host, door);
	return { door, host, lair };
}

/**
 * Notes what the fall of a guard of the Abyss changes on the door: Fafnir leaves the key the first time, which shows
 * it, and every other lights its seal.
 */
export function noteSeal(game: Game, foe: Foe, before: WorldProgress): void {
	let { progress, room, seed } = game;
	let { world } = progress;
	if (!hasKey(seed, before) && hasKey(seed, world)) {
		if (game.rooms.some(isLair)) room.world?.fixtures.push(doorIn(room));
		game.emit("lair-key", foe);
		return;
	}
	let known = sealsOf(seed, before);
	if (sealsOf(seed, world).some((isLit, index) => isLit && !known[index])) {
		game.emit("seal-lit", foe);
	}
}
