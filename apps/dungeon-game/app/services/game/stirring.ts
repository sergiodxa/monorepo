/**
 * What stirs in the dungeon put on its floors: the outbreaks that fill the rooms with one species, the
 * rare foes somebody has seen, and what the playthrough remembers once they fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "./engine";
import type { Foe, FoeSpecies, Progress, Room } from "./types";

import {
	containOutbreak,
	defeatRare,
	outbreakGroup,
	outbreakOn,
	rareOn,
} from "./economy/outbreaks";
import { takenOn } from "./economy/taken";
import { createFoe } from "./foes/create";
import { habitatOf, speciesOn } from "./foes/parties";
import { placeVisit } from "./kings/placing";
import { occupy } from "./kings/taken";
import { findSpot, hasSpots, maskOf, SAFE_GROUND } from "./world/groups";
import { withoutHall } from "./world/halls";
import { stratumOf } from "./world/strata";

/** The kinds of room whose foes belong to it, which nothing that stirs takes away. */
const KEPT: ReadonlySet<string | undefined> = new Set([
	"champion",
	"boss",
	"court",
	"sanctuary",
	"lair",
]);

/** The outbreak each floor was filled with, which clearing the floor ends. */
const FILLED = new WeakMap<ReadonlyArray<Room>, string>();

/** Whether a floor was filled by the outbreak that clearing it ends. */
export function isOutbreakHere(rooms: ReadonlyArray<Room>): boolean {
	return FILLED.has(rooms);
}

/** Leaves a floor out of its outbreak, as one walked before the outbreak came. */
export function leaveQuiet(rooms: ReadonlyArray<Room>): void {
	FILLED.delete(rooms);
}

/** The common species that can wait on a floor of this playthrough. */
export function speciesIn(
	seed: number,
	{ world }: Pick<Progress, "world">,
): (floor: number) => FoeSpecies[] {
	return (floor) => speciesOn(stratumOf(seed, floor, world), floor);
}

/** Puts one more foe in a room, where its species waits and away from whoever is there. */
function add(
	room: Room,
	species: FoeSpecies,
	{
		floor,
		random,
		...how
	}: { floor: number; random: SeededRandom; strong?: boolean; rare?: boolean },
): Foe {
	let ground = room.world?.ground ?? room.tiles.map((row) => ".".repeat(row.length));
	let home = maskOf(room.tiles, ground, habitatOf(species));
	let free = hasSpots(home) ? home : maskOf(room.tiles, ground, SAFE_GROUND);
	let id = room.foes.reduce((most, foe) => Math.max(most, foe.id), 0) + 1;
	let foe = createFoe(id, species, findSpot(free, [...room.foes, ...room.fixtures], random), {
		floor,
		...how,
	});
	room.foes.push(foe);
	return foe;
}

/**
 * Changes a new floor for what stirs on it. Its own stream of chance leaves the rest of the floor as it
 * would be on a quiet day. One a king has taken holds nothing else.
 */
export function stir(
	seed: number,
	progress: Progress,
	{ floor, rooms }: { floor: number; rooms: Room[] },
): void {
	let { day, economy } = progress;
	let taken = takenOn(economy, floor);
	if (taken !== null) return occupy(seed, progress, { floor, rooms, taken });
	let random = createRandom(seed).derive(`stirred-${floor}-${day}`);
	let fights = rooms.filter(({ foes, id, world }) => {
		return id !== 0 && foes.length > 0 && !KEPT.has(world?.kind);
	});
	let outbreak = outbreakOn(economy, floor);
	if (outbreak !== null) {
		FILLED.set(rooms, outbreak.id);
		for (let room of fights) {
			let { foes } = room;
			room.foes = [];
			for (let [index, species] of outbreakGroup(outbreak.species, foes.length).entries()) {
				let { rare = false, strong = false } = foes[index] ?? {};
				add(room, species, { floor, random, rare, strong });
			}
		}
	}
	if (outbreak === null) placeVisit(seed, progress, { floor, rooms });
	let rare = rareOn(economy, floor);
	let open = fights.filter(({ world }) => world?.kind !== "court");
	if (rare !== null && open.length > 0) {
		add(random.pick(open), rare.species, { floor, random, rare: true });
	}
}

/** Notes the fall of a foe: a rare one that was reported, or the last one of an outbreak's floor, where one with a name of its own does not count. */
export function noteStirring(game: Game, foe: Foe): void {
	let { floor, progress, rooms } = game;
	if (foe.rare && foe.isMission !== true) {
		progress.economy = defeatRare(progress.economy, floor, foe.species);
	}
	let outbreak = outbreakOn(progress.economy, floor);
	if (outbreak === null || FILLED.get(rooms) !== outbreak.id) return;
	let isOfFloor = ({ isHorde, request, rival }: Foe) =>
		isHorde !== true && (rival ?? request) === undefined;
	if (withoutHall(rooms).some(({ foes }) => foes.some(isOfFloor))) return;
	progress.economy = containOutbreak(progress.economy, floor);
	game.emit("contained", foe);
}
