/**
 * The wanderer of the week put on its floor: where it waits, when it comes and goes, and what it leaves.
 * It has a room for itself for one day, and only a fight that has already begun keeps it any longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "./engine";
import type { Foe, Progress, Room } from "./types";

import { DROPS, GEMS } from "./balance";
import { defeatWanderer, wandererOn } from "./economy/weekly";
import { createFoe } from "./foes/create";
import { hasName, isAwake } from "./foes/state";
import { isWanderer } from "./foes/wanderers";
import { missionRooms } from "./growing";
import { findEquipment } from "./loot";
import { takenIn } from "./named/having";
import { leaveGems, leaveItem } from "./pack";
import { findSpot, hasSpots, isFight, maskOf, SAFE_GROUND } from "./world/groups";

/** The rooms whose foes belong to them, which a wanderer leaves alone. */
const KEPT: ReadonlySet<string | undefined> = new Set([
	"champion",
	"boss",
	"court",
	"sanctuary",
	"lair",
]);

/** Whether a wanderer waits in a room. */
function isHeld({ foes }: Room): boolean {
	return foes.some(({ species }) => isWanderer(species));
}

/**
 * The rooms a wanderer can wait in, from the first kind that the floor has: any fight away from the stairs
 * down, so nobody has to face it on the way, then the stairs too.
 */
function roomsFor(rooms: ReadonlyArray<Room>, taken: ReadonlySet<number>): Room[] {
	let fights = rooms.filter(({ id, world }) => {
		if (id === 0 || taken.has(id) || KEPT.has(world?.kind)) return false;
		return world === undefined || isFight(world.kind);
	});
	let aside = fights.filter(({ fixtures }) => fixtures.every(({ kind }) => kind !== "stairs-down"));
	return aside.length > 0 ? aside : fights;
}

/**
 * Puts today's wanderer on its floor, in the place of the foes of one room. It has its own stream of
 * chance, so the rest of the floor stays as it would be, and it keeps out of the mission's rooms, of a
 * rival's, of a veteran's, of a foe somebody asked about and of the one the character is in.
 */
export function placeWanderer(
	seed: number,
	progress: Progress,
	{ floor, rooms }: { floor: number; rooms: Room[] },
	current?: number,
): void {
	let species = wandererOn(progress, floor);
	if (species === null) return;
	let taken = new Set(missionRooms(seed, progress, { floor, rooms }));
	if (current !== undefined) taken.add(current);
	for (let { foes, id } of rooms) {
		if (foes.some(hasName)) taken.add(id);
	}
	let places = roomsFor(rooms, taken);
	if (places.length === 0) return;
	let random = createRandom(seed).derive(`wandering-${floor}-${progress.day}`);
	let room = random.pick(places);
	let ground = room.world?.ground ?? room.tiles.map((row) => ".".repeat(row.length));
	let free = maskOf(room.tiles, ground, SAFE_GROUND);
	let spot = findSpot(hasSpots(free) ? free : room.tiles, room.fixtures, random);
	room.foes = [createFoe(1, species, spot, { floor })];
}

/**
 * Brings the floor the character is on up to date with the calendar, on every morning and in every room
 * they come into. One whose day is over leaves, unless it is fighting them right there.
 */
export function followWanderer(game: Game): void {
	let { current, floor, place, progress, rooms, seed } = game;
	if (place !== "floor") return;
	let due = wandererOn(progress, floor);
	for (let room of rooms) {
		room.foes = room.foes.filter((foe) => {
			if (!isWanderer(foe.species) || foe.species === due) return true;
			return room.id === current && isAwake(foe);
		});
	}
	if (due !== null && !rooms.some(isHeld)) placeWanderer(seed, progress, { floor, rooms }, current);
}

/** Notes the fall of a wanderer, which always leaves a good piece and a gem, even after its day. */
export function noteWanderer(game: Game, foe: Foe): void {
	if (!isWanderer(foe.species)) return;
	let { floor, progress, seed } = game;
	progress.economy = defeatWanderer(progress.economy, foe.species);
	let { least, luck } = DROPS.wanderer;
	let making = { level: floor, luck, least, isNew: true, taken: takenIn(game) };
	leaveItem(game, findEquipment(seed, progress, making), foe);
	leaveGems(game, GEMS.from.wanderer, foe);
}
