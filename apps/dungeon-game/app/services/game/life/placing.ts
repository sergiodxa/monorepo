/**
 * Decides who is asleep or busy on a new floor and where a hunt is under way. It has a stream of chance of its own, so
 * the rooms, the groups and the chests of a seed stay as they were, and it never touches whoever has a part of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Foe, FoeSpecies, Progress, Room, Vector } from "../types";
import type { RoomKind } from "../world/types";

import { FACINGS } from "../combat";
import { outbreakOn } from "../economy/outbreaks";
import { takenOn } from "../economy/taken";
import { hasBar, isBoss } from "../foes/bosses";
import { createFoe } from "../foes/create";
import { isLone } from "../foes/guardian";
import { mindOf } from "../foes/mind";
import { habitatOf } from "../foes/parties";
import { hasName } from "../foes/state";
import { fits } from "../movement";
import { speciesIn } from "../stirring";
import { isClear } from "../world/geometry";
import { findSpot, hasSpots, maskOf, SAFE_GROUND } from "../world/groups";

import type { Pastime } from "./state";

import { HUNT, LIFE, WILD } from "./balance";
import { eats, foodOf } from "./chains";
import { habitsOf } from "./habits";
import { standInFor } from "./wild";

/** The rooms where somebody may be asleep or busy. */
const CALM: ReadonlySet<RoomKind | undefined> = new Set<RoomKind>(["combat", "hazard"]);

/** The rooms where those who eat each other are found at it. */
const HUNTED: ReadonlySet<RoomKind | undefined> = new Set<RoomKind>([
	"combat",
	"hazard",
	"nest",
	"stairs",
]);

/** The tries to find a place beside somebody before leaving them where they stand. */
const TRIES = 12;

/** Whether a foe is one of the many, with no part of its own that somebody counts on. */
function isCommon(foe: Foe): boolean {
	let { isHorde, isMission, isSpawned, rare, serves, species, traits } = foe;
	if (isBoss(species) || hasBar(species) || isLone(species) || hasName(foe)) return false;
	return !rare && traits === undefined && !(isHorde ?? isMission ?? isSpawned ?? serves ?? false);
}

/** Gives the hunters nobody hunts their food, shared out between them, and answers whether there was any hunt. */
export function beginHunts(foes: ReadonlyArray<Foe>): boolean {
	let isEaten = ({ species }: Foe) => foes.some((one) => eats(one.species, species));
	let hunters = foes
		.filter((one) => !isEaten(one) && foes.some((other) => eats(one.species, other.species)))
		.map((hunter): { hunter: Foe; food: Foe[] } => ({ hunter, food: [] }));
	for (let one of foes) {
		let [least] = hunters
			.filter(({ hunter }) => eats(hunter.species, one.species))
			.sort((first, second) => first.food.length - second.food.length);
		least?.food.push(one);
	}
	let way = { x: 0, y: 1 };
	for (let { food, hunter } of hunters) {
		if (food.length === 0) continue;
		let mind = mindOf(hunter);
		mind.hidden = false;
		mind.hunt = {
			role: "hunter",
			food,
			step: "chase",
			time: 0,
			total: 0,
			way,
			hasLanded: false,
		};
		let left = Math.ceil(HUNT.bites / food.length);
		for (let one of food) {
			mindOf(one).hidden = false;
			mindOf(one).hunt = { role: "food", hunter, left, tired: 0, thrown: 0, way };
		}
	}
	return hunters.length > 0;
}

/** Puts a foe in a room, on the ground its kind likes and away from whoever is there. */
function add(
	room: Room,
	id: number,
	{ floor, random, species }: { floor: number; random: SeededRandom; species: FoeSpecies },
): void {
	let ground = room.world!.ground;
	let home = maskOf(room.tiles, ground, habitatOf(species));
	let free = hasSpots(home) ? home : maskOf(room.tiles, ground, SAFE_GROUND);
	let spot = findSpot(free, [...room.foes, ...room.fixtures], random);
	room.foes.push(createFoe(id, species, spot, { floor }));
}

/** Has the food of a hunter in its room, in the place of the others of its own kind or beside one that is alone. */
function bringFood(
	room: Room,
	hunter: Foe,
	{ floor, known, random }: { floor: number; known: ReadonlySet<FoeSpecies>; random: SeededRandom },
): void {
	let menu = foodOf(hunter.species).filter((one) => known.has(one));
	if (menu.length === 0) return;
	let species = random.pick(menu);
	let others = room.foes.filter((one) => one !== hunter);
	let ids =
		others.length > 0
			? others.map(({ id }) => id)
			: [Math.max(...room.foes.map(({ id }) => id)) + 1];
	room.foes = [hunter];
	for (let id of ids) add(room, id, { floor, random, species });
}

/** Has the other half of a room take the place of the kinds that keep away, so nobody finds it emptier. */
function thin(
	room: Room,
	{ floor, known, random, scarce }: Parameters<typeof standInFor>[1],
): void {
	let gone = room.foes.filter(
		({ species }) => scarce.includes(species) && random.bool(WILD.missing),
	);
	if (gone.length === 0) return;
	let [{ species }] = gone as [Foe];
	let other = standInFor(species, { floor, known, random, scarce });
	if (other === null) return;
	let next = Math.max(...room.foes.map(({ id }) => id)) + 1;
	room.foes = room.foes.filter((one) => !gone.includes(one));
	for (let { id } of gone) add(room, id, { floor, random, species: other });
	let { more, most } = WILD.group;
	if (!eats(species, other)) return;
	for (let extra = 0; extra < more && room.foes.length < most; extra++) {
		add(room, next + extra, { floor, random, species: other });
	}
}

/** A place beside somebody where another one can stand with nothing between them, or null. */
function besideOf(room: Room, { x, y }: Vector, taken: ReadonlyArray<Vector>): Vector | null {
	for (let turn = 0; turn < TRIES; turn++) {
		let side = turn % 2 === 0 ? 1 : -1;
		let spot = {
			x: x + side * LIFE.beside,
			y: y + Math.ceil(Math.floor(turn / 2) / 2) * (turn % 4 < 2 ? 8 : -8),
		};
		let isFree = taken.every((one) => Math.hypot(one.x - spot.x, one.y - spot.y) >= 18);
		if (isFree && fits(room, spot) && isClear(room, { x, y }, spot)) return spot;
	}
	return null;
}

/** Turns two foes to each other. */
function meet(one: Foe, other: Foe): void {
	one.facing = other.x > one.x ? "right" : "left";
	other.facing = other.x > one.x ? "left" : "right";
}

/** Has two foes talk side by side, or answers false when the room gives them no place for it. */
function pairUp(room: Room, one: Foe, other: Foe): boolean {
	let taken = room.foes.filter((foe) => foe !== one && foe !== other);
	let spot = besideOf(room, one, [...taken, ...room.fixtures]);
	if (spot === null) return false;
	Object.assign(other, spot);
	meet(one, other);
	mindOf(one).busy = { doing: "talking", time: 0, at: other };
	mindOf(other).busy = { doing: "talking", time: LIFE.practice, at: one };
	return true;
}

/** Whether nothing stands in the way of what a foe has before its feet. */
function hasRoomAhead(room: Room, { facing, x, y }: Foe, far: number): Vector | null {
	let front = FACINGS[facing];
	let spot = { x: x + front.x * far, y: y + front.y * far * 0.6 };
	return isClear(room, { x, y }, spot) && fits(room, spot) ? spot : null;
}

/** Finds each of the awake something of its own to do, and has two of them talk or share a fire when they can. */
function occupy(room: Room, foes: ReadonlyArray<Foe>, random: SeededRandom): void {
	let free = foes.slice();
	let talkers = free.filter(({ species }) => habitsOf(species).includes("talking"));
	if (talkers.length >= 2 && random.bool(0.6) && pairUp(room, talkers[0]!, talkers[1]!)) {
		free = free.filter((one) => one !== talkers[0] && one !== talkers[1]);
	}
	for (let foe of free) {
		let alone = habitsOf(foe.species).filter((one) => one !== "talking" && one !== "asleep");
		if (alone.length === 0) continue;
		let doing: Pastime = random.pick(alone);
		foe.facing = random.pick(["down", "left", "right"] as const);
		let ahead = hasRoomAhead(room, foe, doing === "warming" ? 17 : 11);
		if (ahead === null && (doing === "warming" || doing === "eating")) continue;
		mindOf(foe).busy = { doing, time: random.float(0, LIFE.practice), at: ahead };
	}
}

/** Finds the foes of a room asleep or busy. */
function settle(room: Room, random: SeededRandom): void {
	let foes = room.foes.filter((foe) => !mindOf(foe).hidden && habitsOf(foe.species).length > 0);
	let sleepers = foes.filter(({ species }) => habitsOf(species).includes("asleep"));
	if (sleepers.length > 0 && random.bool(LIFE.asleep)) {
		for (let foe of sleepers) {
			foe.facing = random.pick(["down", "left", "right"] as const);
			mindOf(foe).busy = { doing: "asleep", time: random.float(0, 2), at: null };
		}
		return;
	}
	occupy(room, foes, random);
}

/**
 * Has some rooms of a new floor live on their own. Floors with an outbreak or a king, rooms with somebody who has a
 * name, a mission or a rank, and everybody in them, wait as they always did. The kinds in `scarce` keep away.
 */
export function placeLife(
	seed: number,
	progress: Progress,
	{
		floor,
		rooms,
		scarce,
	}: { floor: number; rooms: ReadonlyArray<Room>; scarce: ReadonlyArray<FoeSpecies> },
): void {
	let { day, economy } = progress;
	if (outbreakOn(economy, floor) !== null || takenOn(economy, floor) !== null) return;
	let known = new Set(speciesIn(seed, progress)(floor));
	let stream = createRandom(seed).derive(`life-${floor}-${day}`);
	for (let room of rooms) {
		let kind = room.world?.kind;
		if (room.foes.length === 0 || !HUNTED.has(kind) || !room.foes.every(isCommon)) continue;
		let random = stream.derive(`room-${room.id}`);
		if (CALM.has(kind)) {
			thin(room, { floor, known, random: stream.derive(`thin-${room.id}`), scarce });
		}
		if (kind === "combat") {
			let [first] = room.foes;
			let isOneKind = room.foes.every(({ species }) => species === first!.species);
			if (isOneKind && room.foes.length < 4 && random.bool(HUNT.rooms)) {
				bringFood(room, first!, { floor, known, random });
			}
		}
		if (beginHunts(room.foes)) continue;
		if (CALM.has(kind) && random.bool(LIFE.rooms)) settle(room, random);
	}
}

/** Leaves out of a hunt whoever is no longer in the room, which ends the hunts of those left alone. */
export function settleLife(room: Room): void {
	for (let foe of room.foes) {
		let mind = mindOf(foe);
		if (mind.hunt === null) continue;
		let { hunt } = mind;
		let isOn =
			hunt.role === "food"
				? room.foes.includes(hunt.hunter)
				: hunt.food.some((one) => room.foes.includes(one));
		if (!isOn) mind.hunt = null;
	}
}
