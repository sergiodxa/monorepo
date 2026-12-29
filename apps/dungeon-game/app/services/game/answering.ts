/**
 * How the dungeon answers when the last foe of a floor falls: a guardian made of the floor itself, once a
 * day on each one, in a room away from the character and out of the way down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "./engine";
import type { Foe, Room } from "./types";

import { DROPS, GEMS } from "./balance";
import { isAwake } from "./foes";
import { createFoe } from "./foes/create";
import { isGuardian, makeOf } from "./foes/guardian";
import { findEquipment } from "./loot";
import { takenIn } from "./named/having";
import { leaveGems, leaveItem } from "./pack";
import { findSpot, hasSpots, isFight, maskOf, SAFE_GROUND } from "./world/groups";
import { withoutHall } from "./world/halls";
import { stratumOf } from "./world/strata";

/** The kinds of room of a floor that never answers: where people live, and where a boss stands. */
const SILENT: ReadonlySet<string | undefined> = new Set(["city", "boss", "threshold"]);

/** The kinds of room the giant would rather not wait in, among traps that would wear it down. */
const HARMFUL: ReadonlySet<string | undefined> = new Set(["hazard"]);

/** What names the answer of a floor among what was opened today, which every morning forgets. */
function answerOf(floor: number): string {
	return `${floor}/guardian`;
}

/** The part of a room a giant can stand on: whether each tile is free, away from the walls of a corridor. */
function groundOf(room: Room): ReadonlyArray<string> {
	let ground = room.world?.ground ?? room.tiles.map((row) => ".".repeat(row.length));
	let free = maskOf(room.tiles, ground, SAFE_GROUND);
	return hasSpots(free) ? free : room.tiles;
}

/** How many tiles of a room are free. */
function spaceOf(room: Room): number {
	return groundOf(room).join("").replaceAll(/[^.]/g, "").length;
}

/** The first of some lists of rooms that has any. */
function firstOf(...lists: ReadonlyArray<ReadonlyArray<Room>>): ReadonlyArray<Room> {
	return lists.find((rooms) => rooms.length > 0) ?? [];
}

/**
 * The room it appears in: one of the two largest away from the character, where foes fight. It leaves the
 * stairs down free when it can, so nobody has to face it.
 */
function roomFor(rooms: ReadonlyArray<Room>, current: number, random: SeededRandom): Room | null {
	let others = rooms.filter(({ id }) => id !== current && id !== 0);
	let aside = others.filter(({ fixtures }) => fixtures.every(({ kind }) => kind !== "stairs-down"));
	let fights = aside.filter(({ world }) => world === undefined || isFight(world.kind));
	let calm = fights.filter(({ visited, world }) => visited && !HARMFUL.has(world?.kind));
	let best = [...firstOf(calm, fights, aside, others)].sort(
		(one, other) => spaceOf(other) - spaceOf(one),
	);
	return best.length === 0 ? null : random.pick(best.slice(0, 2));
}

/** Whether a foe belongs to the floor; those of a horde are apart, since nobody has to face it. */
function isOfFloor({ isHorde }: Foe): boolean {
	return isHorde !== true;
}

/** Whether the floor of the character has just been left without a foe, and can answer today. */
function isRoused({ floor, place, progress, rooms }: Game): boolean {
	if (place !== "floor" || progress.opened.includes(answerOf(floor))) return false;
	let common = withoutHall(rooms);
	if (common.some(({ foes, world }) => foes.some(isOfFloor) || SILENT.has(world?.kind)))
		return false;
	return true;
}

/**
 * Makes the guardian of a floor when its last foe falls, whatever it was: a champion, a wanderer or a body
 * that had got up. The outbreak and the jobs of the floor have already ended by then.
 */
export function answerFall(game: Game, foe: Foe): void {
	if (isGuardian(foe.species) || !isRoused(game)) return;
	let { current, floor, hero, progress, rooms, seed } = game;
	let random = createRandom(seed).derive(`guardian-${floor}-${progress.day}`);
	let room = roomFor(rooms, current, random);
	if (room === null) return;
	let fixtures = [...room.fixtures, ...(room.world?.fixtures ?? [])];
	let guardian = createFoe(1, "guardian", findSpot(groundOf(room), fixtures, random), { floor });
	let { rules } = stratumOf(seed, floor, progress.world);
	room.foes = [makeOf(guardian, random.pick(rules))];
	progress.opened.push(answerOf(floor));
	game.emit("answered", hero);
}

/**
 * Takes away a guardian of another day, on every morning and in every room the character comes into,
 * unless it is fighting them right there.
 */
export function followGuardian({ current, floor, place, progress, rooms }: Game): void {
	if (place !== "floor" || progress.opened.includes(answerOf(floor))) return;
	for (let room of rooms) {
		room.foes = room.foes.filter(
			(foe) => !isGuardian(foe.species) || (room.id === current && isAwake(foe)),
		);
	}
}

/** Leaves what a guardian always gives: a good piece and a gem, besides its crystal. */
export function noteGuardian(game: Game, foe: Foe): void {
	if (!isGuardian(foe.species)) return;
	let { floor, progress, seed } = game;
	let { least, luck } = DROPS.guardian;
	let making = { level: floor, luck, least, isNew: true, taken: takenIn(game) };
	leaveItem(game, findEquipment(seed, progress, making), foe);
	leaveGems(game, GEMS.from.guardian, foe);
}
