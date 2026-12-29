/**
 * Where a king is met: on a floor it has taken, at the stairs down with its own in every room, or on any
 * other one for a day. The rooms of a taken floor fill again behind the character until its king falls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Foe, Progress, Room, Vector } from "../types";
import type { StyleId } from "../world/types";

import { freeFloor, takenOn } from "../economy/taken";
import { createFoe } from "../foes/create";
import { habitatOf } from "../foes/parties";
import { findEquipment } from "../loot";
import { takenIn } from "../named/having";
import { leaveGems, leaveItem } from "../pack";
import { findSpot, hasSpots, maskOf, SAFE_GROUND } from "../world/groups";
import { hasBoss, isCity, isThreshold, stratumOf } from "../world/strata";

import type { KingSpecies } from "./kinds";

import { COURT, TRIBUTE, VISIT } from "./balance";
import { dismiss, enlist, noteGrave } from "./court";
import { isKing } from "./kinds";
import { KING_RECORDS, kingsIn } from "./kings";
import { shape, variantOf } from "./melting";
import { reignAt } from "./reign";

/** What names the king that visited a floor among what is over today, which every morning forgets. */
function visitOf(floor: number): string {
	return `${floor}/king`;
}

/** The part of a room somebody can stand on. */
export function groundOf(room: Room, habitat = "."): ReadonlyArray<string> {
	let ground = room.world?.ground ?? room.tiles.map((row) => ".".repeat(row.length));
	let home = maskOf(room.tiles, ground, habitat);
	if (hasSpots(home)) return home;
	let free = maskOf(room.tiles, ground, SAFE_GROUND);
	return hasSpots(free) ? free : room.tiles;
}

/** Puts a king in a room with the ones that wait with it, in the place of its foes. */
export function seat(
	room: Room,
	king: KingSpecies,
	{
		at = null,
		floor,
		random,
		style,
	}: { at?: Vector | null; floor: number; random: SeededRandom; style?: StyleId },
): void {
	let taken: Vector[] = [...room.fixtures, ...(room.world?.fixtures ?? [])];
	let spot = at ?? findSpot(groundOf(room), taken, random);
	room.foes = [createFoe(1, king, spot, { floor })];
	if (king === "slime-king") shape(room.foes[0]!, variantOf(style));
	let { court, waits = COURT.waits } = KING_RECORDS[king];
	let most = Math.min(waits, reignAt(floor).court - 1);
	for (let index = 0; index < most; index++) {
		let species = court[index % court.length]!;
		let place = findSpot(groundOf(room, habitatOf(species)), [...taken, ...room.foes], random);
		room.foes.push(enlist(createFoe(index + 2, species, place, { floor }), floor));
	}
	if (room.world === undefined) return;
	room.world.kind = "court";
	room.world.shut = false;
}

/** Whether a king could turn up on a floor for a day: any but the ones where people live or a boss stands. */
function isOpenTo(floor: number): boolean {
	return floor >= VISIT.from && !isCity(floor) && !hasBoss(floor) && !isThreshold(floor);
}

/**
 * Has a king turn up in a room of a floor now and then, away from its stairs so nobody has to face it. Its
 * own stream of chance leaves the rest of the floor as it was, and once it falls it is over for the day.
 */
export function placeVisit(
	seed: number,
	{ day, opened, world }: Progress,
	{ floor, rooms }: { floor: number; rooms: Room[] },
): void {
	if (!isOpenTo(floor) || opened.includes(visitOf(floor))) return;
	let random = createRandom(seed).derive(`king-${floor}-${day}`);
	if (!random.bool(VISIT.chance)) return;
	let stratum = stratumOf(seed, floor, world);
	let kings = kingsIn(stratum);
	let places = rooms.filter(({ id, world }) => id !== 0 && world?.kind === "combat");
	if (kings.length === 0 || places.length === 0) return;
	seat(random.pick(places), random.pick(kings), { floor, random, style: stratum.style });
}

/**
 * Leaves what a king always gives, a good piece and a gem besides its crystal, and frees the floor. A slime that
 * became one by beating the character gives back what it took instead.
 */
export function noteKing(game: Game, foe: Foe): void {
	noteGrave(game, foe);
	if (!isKing(foe.species) || foe.rival !== undefined) return;
	let { floor, progress, seed } = game;
	let { gems, least, luck } = TRIBUTE;
	let making = { level: floor, luck, least, isNew: true, taken: takenIn(game) };
	leaveItem(game, findEquipment(seed, progress, making), foe);
	leaveGems(game, gems, foe);
	progress.opened.push(visitOf(floor));
	if (takenOn(progress.economy, floor) !== null) {
		progress.economy = freeFloor(progress.economy, floor, progress.day);
		game.emit("freed", foe);
	}
	game.emit("king-gone", foe, { species: foe.species });
}

/** Sends away the servants of the kings the character is not with. */
export function leaveCourts({ room, rooms }: Game): void {
	for (let other of rooms) if (other !== room) dismiss(other);
}
