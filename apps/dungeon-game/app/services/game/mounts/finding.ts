/**
 * Where an animal is met: the capybara on every floor from the first camp on, until the character calms it,
 * and then the ones of each stratum, one at a time. Its place comes from a stream of chance of its own, so a
 * floor stays as its seed made it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Progress, Room, Vector } from "../types";
import type { WorldFixture } from "../world/types";

import { findQuietSpot } from "../guildmates/quiet";
import { DEPTHS } from "../world/balance";
import { withoutHall } from "../world/halls";
import { hasBoss, hasSafeZone, isCity, isThreshold } from "../world/strata";

import type { MountId } from "./kinds";
import type { WaitingMount } from "./state";

import { MET_FROM, MET_ON, PAIRS } from "./balance";
import { isApproachable } from "./meeting";
import { restedMount } from "./riding";
import { isClear } from "./steps";

/** A floor as it was just made. */
interface Made {
	floor: number;
	rooms: Room[];
}

/** The rooms of a floor where somebody or something else already waits. */
function takenOn({ guildmates, neighborhood, requests }: Progress, floor: number): number[] {
	let next = neighborhood.hunt?.next;
	let spots = [guildmates.lost, next, ...guildmates.others.sightings];
	return [
		...spots.flatMap((one) => (one?.floor === floor ? [one.room] : [])),
		...requests.taken.flatMap((one) => (one.floor === floor ? (one.spot?.room ?? []) : [])),
	];
}

/** Whether a room is as quiet as an animal wants: nobody in it, and nothing built by hand. */
function isShelter({ foes, id, world }: Room): boolean {
	return id !== 0 && world?.kind === "quiet" && foes.length === 0 && !("adorned" in world);
}

/** Whether a room has a common fight, which is where an armadillo rolls up. */
function isFight({ foes, id, world }: Room): boolean {
	return id !== 0 && world?.kind === "combat" && foes.length > 0 && !("adorned" in world);
}

/**
 * The animal a floor has, or null. The capybara is on all of them until it is found. After it, some floors have one
 * of their stratum, or of one above when those are found, so whoever is already far below meets them as well.
 */
function animalFor(random: SeededRandom, progress: Progress, floor: number): MountId | null {
	let { cheats, mounts } = progress;
	if (!mounts.found.includes("capybara") && !cheats.mount) return "capybara";
	if (!random.bool(MET_ON)) return null;
	let stratum = Math.floor((floor - 1) / DEPTHS.stratum);
	for (let pair of PAIRS.slice(0, stratum + 1).reverse()) {
		let left = pair.filter((kind) => !mounts.found.includes(kind));
		if (left.length > 0) return random.pick(left);
	}
	return null;
}

/** How far a boar has to be able to run, and in how many of the directions around it at least. */
const RUN = { far: 60, ways: 16, least: 4 } as const;

/** Whether a boar would have where to charge from a spot, which a room full of pillars lacks. */
function hasRun(room: Room, { x, y }: Vector): boolean {
	let ways = Array.from({ length: RUN.ways }, (_, index) => (index / RUN.ways) * Math.PI * 2);
	let open = ways.filter((turn) => {
		let end = { x: x + Math.cos(turn) * RUN.far, y: y + Math.sin(turn) * RUN.far };
		return isClear(room, { x, y }, end);
	});
	return open.length >= RUN.least;
}

/** A room with its tall grass counted as ground nobody stands on, so what waits there is seen. */
function openGround(room: Room): Room {
	let world = room.world!;
	return {
		...room,
		world: { ...world, ground: world.ground.map((row) => row.replaceAll('"', "#")) },
	};
}

/**
 * Puts the animal of a floor in it when it is walked for the first time in a trip. It prefers a
 * room without the traps of the style, which a boar always gets since it pushes, and ground without tall grass.
 */
export function placeAnimal(seed: number, progress: Progress, made: Made): void {
	let { floor } = made;
	let { mounts } = progress;
	mounts.waiting = mounts.waiting.filter((one) => one.floor !== floor);
	if (floor < MET_FROM) return;
	if (isCity(floor) || hasBoss(floor) || hasSafeZone(floor) || isThreshold(floor)) return;
	let random = createRandom(seed).derive(`animal-${floor}`);
	let kind = animalFor(random.derive("kind"), progress, floor);
	if (kind === null) return;
	let taken = takenOn(progress, floor);
	let shelters = random
		.shuffle(withoutHall(made.rooms).filter(kind === "armadillo" ? isFight : isShelter))
		.filter(({ id }) => !taken.includes(id));
	let plain = shelters.filter(({ world }) => world!.detail === null);
	let rooms = kind === "boar" ? plain : [...plain, ...shelters];
	for (let room of [...rooms.map(openGround), ...rooms]) {
		let spot = findQuietSpot(room, random);
		if (spot === null || (kind === "boar" && !hasRun(room, spot))) continue;
		mounts.waiting.push({ kind, floor, room: room.id, x: spot.x, y: spot.y });
		return;
	}
}

/** The animal that waits in a room, or null. */
export function animalIn(
	{ floor, place, progress }: Pick<Game, "floor" | "place" | "progress">,
	{ id }: Pick<Room, "id">,
): WaitingMount | null {
	if (place !== "floor") return null;
	let { found, waiting } = progress.mounts;
	let isHere = (one: WaitingMount) =>
		one.floor === floor && one.room === id && !found.includes(one.kind);
	return waiting.find(isHere) ?? null;
}

/** What the button finds of the animal that waits in a room, once it lets somebody come close. */
export function animalsIn(game: Game, room: Room): WorldFixture[] {
	let animal = animalIn(game, room);
	if (animal === null || !isApproachable(room, animal)) return [];
	return [{ kind: "animal", mount: animal.kind, x: animal.x, y: animal.y }];
}

/** Calms the animal of the room, which carries the character from that moment on. */
export function calmAnimal(game: Game): void {
	let { hero, progress, room } = game;
	let animal = animalIn(game, room);
	if (animal === null) return;
	let { kind, x, y } = animal;
	let { mounts } = progress;
	mounts.found = [...mounts.found, kind];
	mounts.chosen = kind;
	mounts.waiting = mounts.waiting.filter((one) => one.kind !== kind);
	delete room.animal;
	Object.assign(hero, { x, y, guard: null, mount: { ...restedMount(kind), isRidden: true } });
	game.emit("mounted", hero);
	game.emit("mount-found", hero, { mount: kind });
}
