/**
 * The sanctuaries of the elements: a room apart, behind a door that only leads there, on one floor of every three with
 * the style that suits the element. Whatever the floor had before stays where it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Foe, Progress, Room, Side, Vector } from "../types";
import type { MaybeWorld } from "../world/geometry";
import type { Charted } from "../world/strata";
import type { RoomKind, RoomWorld, WorldRoom } from "../world/types";

import { teachesNew } from "../grimoires";
import { findEquipment } from "../loot";
import { chanceIn } from "../luck";
import { leaveGems, leaveItem } from "../pack";
import {
	buildTiles,
	carveDoor,
	isSanctuary,
	OPPOSITE,
	ROOM,
	SIDES,
	spanOf,
	STEPS,
	TILE,
} from "../world/geometry";
import { ARENA } from "../world/interiors";
import { isSound } from "../world/shapes";
import { hasBoss, isCity, isThreshold, stratumOf, styleSpan } from "../world/strata";

import type { LordSpecies } from "./kinds";

import { CIRCLE, KNOWN, OFFERING, RETURNS, SANCTUARIES } from "./balance";
import { isLord, LORDS } from "./kinds";
import { lordOf } from "./lords";

/** The kinds of room the door of a sanctuary can be in, the first ones when there are any. */
const HOSTS: ReadonlyArray<RoomKind> = ["quiet", "combat", "hazard", "champion", "nest", "stairs"];

/** The tiles in front of each door that have to be free for one to open there, by column and row. */
const STEPS_IN: Readonly<Record<Side, ReadonlyArray<readonly [number, number]>>> = {
	up: [
		[9, 3],
		[10, 3],
	],
	right: [
		[18, 6],
		[18, 7],
	],
	down: [
		[9, 10],
		[10, 10],
	],
	left: [
		[1, 6],
		[1, 7],
	],
};

/** How far anything used in a room stays from a door that opens there, in pixels. */
const CLEAR = 40;

/** The lord whose sanctuary is on a floor, or null; the seed picks one of the three floors of its style. */
export function lordOn(seed: number, floor: number, world?: Charted): LordSpecies | null {
	let { from, to } = styleSpan(floor);
	let open = Array.from({ length: to - from + 1 }, (_, index) => from + index).filter(
		(one) => !hasBoss(one) && !isCity(one) && !isThreshold(one),
	);
	if (!open.includes(floor)) return null;
	let { style } = stratumOf(seed, floor, world);
	let lord = LORDS.find((one) => SANCTUARIES[one].style === style);
	if (lord === undefined) return null;
	return createRandom(seed).derive(`sanctuary-${from}`).pick(open) === floor ? lord : null;
}

/** Whether a room of the floor already stands on a place of its grid. */
function isTaken(rooms: ReadonlyArray<Room>, x: number, y: number): boolean {
	return rooms.some((room) => {
		let { across, down } = spanOf(room);
		let { at } = room;
		return x >= at.x && x < at.x + across && y >= at.y && y < at.y + down;
	});
}

/**
 * Where the things of the detail of a room are, or null for one laid all along the floor, as rails are, which leaves no
 * wall that is surely free.
 */
function thingsOf({ detail }: RoomWorld): Vector[] | null {
	let things: unknown[] = Object.values(detail?.laid ?? {}).flat();
	let isSpot = (one: unknown): one is Vector =>
		typeof one === "object" && one !== null && "x" in one && "y" in one;
	return things.every(isSpot) ? things : null;
}

/** Whether opening a door takes more rock than its own wall, as in a room whose outline stays away from it. */
function isCut(carved: ReadonlyArray<string>, tiles: ReadonlyArray<string>): boolean {
	return carved.some((line, row) =>
		Array.from(line).some((sign, column) => {
			let isInside = row > 2 && row < ROOM.rows - 1 && column > 0 && column < ROOM.columns - 1;
			return isInside && sign !== tiles[row]![column];
		}),
	);
}

/** Whether a door can open in a wall of a room: into free space, with floor in front of it and nothing in its way. */
function canOpen(rooms: ReadonlyArray<MaybeWorld>, room: MaybeWorld, side: Side): boolean {
	let { at, doors, fixtures, tiles, world } = room;
	if (world === undefined || doors[side] !== undefined) return false;
	let { across, down } = spanOf(room);
	if (across * down > 1 || isTaken(rooms, at.x + STEPS[side].x, at.y + STEPS[side].y)) return false;
	let carved = carveDoor(tiles, side);
	if (isCut(carved, tiles) && !isSound(carved)) return false;
	let isFree = STEPS_IN[side].every(
		([column, row]) => carved[row]![column] === "." && !"^wl".includes(world.ground[row]![column]!),
	);
	let things = thingsOf(world);
	if (!isFree || things === null) return false;
	let [first, last] = [STEPS_IN[side][0]!, STEPS_IN[side][1]!];
	let step = { x: ((first[0] + last[0] + 1) * TILE) / 2, y: ((first[1] + last[1] + 1) * TILE) / 2 };
	let used = [...fixtures, ...world.fixtures, ...world.slits, ...things];
	return used.every(({ x, y }) => Math.hypot(x - step.x, y - step.y) > CLEAR);
}

/** The doors a sanctuary could be behind, those of the most peaceful kind of room first and in an order of chance after. */
function doorsFor(
	rooms: ReadonlyArray<MaybeWorld>,
	random: SeededRandom,
): { room: MaybeWorld; side: Side }[] {
	let all = rooms.flatMap((room) =>
		SIDES.filter((side) => canOpen(rooms, room, side)).map((side) => ({ room, side })),
	);
	let shuffled = random.shuffle(all);
	return HOSTS.flatMap((kind) => shuffled.filter(({ room }) => room.world!.kind === kind));
}

/** The sanctuary behind a door: one screen with four pillars, the same ground everywhere and its circle, with nobody in it. */
function behind(host: WorldRoom, side: Side, id: number): WorldRoom {
	let doors = { [OPPOSITE[side]]: host.id };
	let tiles = buildTiles(ARENA, doors);
	let world: RoomWorld = {
		...host.world,
		kind: "sanctuary",
		detail: null,
		ground: tiles.map((row) => ".".repeat(row.length)),
		slits: [],
		fixtures: [{ kind: "circle", ...CIRCLE }],
		veins: [],
		shut: false,
		boss: null,
		guardian: null,
		buildings: [],
	};
	delete world.bed;
	return {
		id,
		at: { x: host.at.x + STEPS[side].x, y: host.at.y + STEPS[side].y },
		tiles,
		doors,
		depth: host.depth + 1,
		foes: [],
		fixtures: [],
		crystals: [],
		visited: false,
		world,
	};
}

/**
 * Adds the sanctuary of a floor that has one, as its last room, so the number of every other is the one it had. Its
 * door is the only thing it changes in the room beside it.
 */
export function addSanctuary(
	seed: number,
	{ floor, world }: { floor: number; world?: Charted },
	rooms: MaybeWorld[],
): void {
	if (lordOn(seed, floor, world) === null) return;
	let [found] = doorsFor(rooms, createRandom(seed).derive(`sanctuary-door-${floor}`));
	if (found === undefined) return;
	let { room, side } = found;
	let id = rooms.length;
	room.doors = { ...room.doors, [side]: id };
	room.tiles = carveDoor(room.tiles, side);
	rooms.push(behind(room as WorldRoom, side, id));
}

/** Leaves the circle of a floor dark while its lord, which fell there a few days ago, is away. */
export function darkenCircle(
	{ day, world }: Progress,
	{ floor, rooms }: { floor: number; rooms: Room[] },
): void {
	let fallen = world.lords.find((one) => one.floor === floor);
	if (fallen === undefined || day - fallen.day >= RETURNS) return;
	let circle = rooms.find(isSanctuary)?.world?.fixtures.find(({ kind }) => kind === "circle");
	if (circle !== undefined) circle.used = true;
}

/**
 * Leaves what a lord gives: a good piece and a gem each time, and the grimoire of its element the first one. Whoever
 * has nothing to learn from it gets another gem instead.
 */
export function noteLord(game: Game, foe: Foe): void {
	if (!isLord(foe.species)) return;
	let { floor, progress, seed } = game;
	let { lords } = progress.world;
	let spell = lordOf(foe.species)!.teaches;
	if (lords.every(({ lord }) => lord !== foe.species)) {
		if (teachesNew(progress, spell))
			leaveItem(game, { type: "grimoire", id: `grimoire-lord-${foe.species}`, spell }, foe);
		else leaveGems(game, KNOWN.gems, foe);
	}
	let { gems, least, luck } = OFFERING;
	let making = { level: floor, luck, least, isNew: true, ...chanceIn(game) };
	leaveItem(game, findEquipment(seed, progress, making), foe);
	leaveGems(game, gems, foe);
	let others = lords.filter((one) => one.floor !== floor);
	progress.world = {
		...progress.world,
		lords: [...others, { lord: foe.species, floor, day: progress.day }],
	};
	game.emit("lord-gone", foe, { species: foe.species });
}
