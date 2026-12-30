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
import type { Foe, Progress, Room, Side } from "../types";
import type { MaybeWorld } from "../world/geometry";
import type { Charted } from "../world/strata";
import type { RoomKind, RoomWorld, WorldRoom } from "../world/types";

import { teachesNew } from "../grimoires";
import { findEquipment } from "../loot";
import { chanceIn } from "../luck";
import { leaveGems, leaveItem } from "../pack";
import { buildTiles, carveDoor, isSanctuary, OPPOSITE, SIDES } from "../world/geometry";
import { ARENA } from "../world/interiors";
import { canOpen, isTaken, placeBeside } from "../world/openings";
import { hasBoss, isCity, isThreshold, stratumOf, styleSpan } from "../world/strata";

import type { LordSpecies } from "./kinds";

import { CIRCLE, KNOWN, OFFERING, RETURNS, SANCTUARIES } from "./balance";
import { isLord, LORDS } from "./kinds";
import { lordOf } from "./lords";

/** The kinds of room the door of a sanctuary can be in, the first ones when there are any. */
const HOSTS: ReadonlyArray<RoomKind> = ["quiet", "combat", "hazard", "champion", "nest", "stairs"];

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

/** The doors a sanctuary could be behind, those of the most peaceful kind of room first and in an order of chance after. */
function doorsFor(
	rooms: ReadonlyArray<MaybeWorld>,
	random: SeededRandom,
): { room: MaybeWorld; side: Side }[] {
	let all = rooms.flatMap((room) =>
		SIDES.filter((side) => canOpen(room, side) && !isTaken(rooms, placeBeside(room, side))).map(
			(side) => ({ room, side }),
		),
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
		at: placeBeside(host, side),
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
