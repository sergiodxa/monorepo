/**
 * Decides who is asleep or busy on a new floor. It has a stream of chance of its own, so
 * the rooms, the groups and the chests of a seed stay as they were, and it never touches whoever has a part of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Foe, Progress, Room, Vector } from "../types";
import type { RoomKind } from "../world/types";

import { FACINGS } from "../combat";
import { outbreakOn } from "../economy/outbreaks";
import { takenOn } from "../economy/taken";
import { hasBar, isBoss } from "../foes/bosses";
import { isLone } from "../foes/guardian";
import { mindOf } from "../foes/mind";
import { hasName } from "../foes/state";
import { fits } from "../movement";
import { isClear } from "../world/geometry";

import type { Pastime } from "./state";

import { LIFE } from "./balance";
import { habitsOf } from "./habits";

/** The rooms where somebody may be asleep or busy. */
const CALM: ReadonlySet<RoomKind | undefined> = new Set<RoomKind>(["combat", "hazard"]);

/** The tries to find a place beside somebody before leaving them where they stand. */
const TRIES = 12;

/** Whether a foe is one of the many, with no part of its own that somebody counts on. */
function isCommon(foe: Foe): boolean {
	let { isHorde, isMission, isSpawned, rare, serves, species, traits } = foe;
	if (isBoss(species) || hasBar(species) || isLone(species) || hasName(foe)) return false;
	return !rare && traits === undefined && !(isHorde ?? isMission ?? isSpawned ?? serves ?? false);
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
 * name, a mission or a rank, and everybody in them, wait as they always did.
 */
export function placeLife(
	seed: number,
	progress: Progress,
	{ floor, rooms }: { floor: number; rooms: ReadonlyArray<Room> },
): void {
	let { day, economy } = progress;
	if (outbreakOn(economy, floor) !== null || takenOn(economy, floor) !== null) return;
	let stream = createRandom(seed).derive(`life-${floor}-${day}`);
	for (let room of rooms) {
		if (room.foes.length === 0 || !CALM.has(room.world?.kind) || !room.foes.every(isCommon))
			continue;
		let random = stream.derive(`room-${room.id}`);
		if (random.bool(LIFE.rooms)) settle(room, random);
	}
}
