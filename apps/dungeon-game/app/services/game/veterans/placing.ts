/**
 * The veterans in the running game: each waits in one room of its floor, whose doors stay open, until it
 * falls and leaves a good piece, or beats the character and goes on as a rival.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Progress, Room, Vector } from "../types";

import { createFoe } from "../foes/create";
import { hasName } from "../foes/state";
import { isWanderer } from "../foes/wanderers";
import { missionRooms } from "../growing";
import { findEquipment } from "../loot";
import { takenIn } from "../named/having";
import { leaveGems, leaveItem } from "../pack";
import { empower } from "../rivals/power";
import { roomFor, spotFor } from "../rivals/rivals";
import { withoutHall } from "../world/halls";

import type { Veteran } from "./state";

import { VETERANS } from "./balance";
import { luckOf, veteranOn, veteranPower } from "./veterans";

/** The middle of a room, which a veteran waits as close to as it can, in pixels. */
const MIDDLE = { x: 160, y: 96 } as const;

/** A veteran as a foe of its floor. It never hides, so it can be seen from the door and left alone. */
export function raiseVeteran(veteran: Veteran, id: number, at: Vector): Foe {
	let { floor, species, traits } = veteran;
	let foe = createFoe(id, species, at, { floor, strong: true, traits });
	foe.veteran = veteran;
	return empower(foe, veteranPower(floor));
}

/** The rooms of a floor that belong to somebody else: missions, whoever has a name, and what waits to be found. */
function takenRooms(
	seed: number,
	progress: Progress,
	{ floor, rooms }: { floor: number; rooms: Room[] },
): Set<number> {
	let taken = new Set(missionRooms(seed, progress, { floor, rooms }));
	for (let { foes, id } of rooms) {
		if (foes.some((foe) => hasName(foe) || isWanderer(foe.species))) taken.add(id);
	}
	for (let { floor: on, spot } of progress.requests.taken) {
		if (on === floor && spot !== null) taken.add(spot.room);
	}
	let { lost } = progress.guildmates;
	if (lost?.floor === floor) taken.add(lost.room);
	return taken;
}

/**
 * Puts the veteran of a floor on it, in the place of the common foes of its room, whose doors stay open. It
 * comes after everybody else, and with every room taken there is none on that trip.
 */
export function placeVeteran(
	seed: number,
	progress: Progress,
	at: { floor: number; rooms: Room[] },
): void {
	let { floor, rooms } = at;
	let veteran = veteranOn(seed, progress, floor);
	if (veteran === null || rooms.length < 2) return;
	let home = luckOf(seed, floor)
		.derive("room")
		.int(1, withoutHall(rooms).length - 1);
	let room = roomFor(rooms, home, takenRooms(seed, progress, at));
	if (room === undefined) return;
	room.foes = room.foes.filter(({ rare }) => rare);
	if (room.world !== undefined) room.world.shut = false;
	let id = room.foes.reduce((most, foe) => Math.max(most, foe.id), 0) + 1;
	let spot = spotFor(room, { ...MIDDLE, species: veteran.species });
	room.foes.push(raiseVeteran(veteran, id, spot));
}

/** Notes the fall of a veteran, which never comes back and always leaves a good piece and a gem. */
export function noteVeteran(game: Game, foe: Foe): void {
	let { veteran } = foe;
	if (veteran === undefined) return;
	let { floor, progress, seed } = game;
	progress.veterans.gone.push(veteran.floor);
	let { gems, least, luck } = VETERANS;
	let making = { level: floor, luck, least, isNew: true, taken: takenIn(game) };
	leaveItem(game, findEquipment(seed, progress, making), foe);
	leaveGems(game, gems, foe);
	game.emit("veteran-beaten", foe, { veteran });
}
