/**
 * Where an animal is met: scared, in a quiet room of every floor from the first camp on, until the character
 * calms it. Its place comes from a stream of chance of its own, so a floor stays as its seed made it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Progress, Room } from "../types";
import type { WorldFixture } from "../world/types";

import { findQuietSpot } from "../guildmates/quiet";
import { withoutHall } from "../world/halls";
import { hasBoss, hasSafeZone, isCity, isThreshold } from "../world/strata";

import type { WaitingMount } from "./state";

import { MET_FROM } from "./balance";
import { mountOf, restedMount } from "./riding";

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

/** A room with its tall grass counted as ground nobody stands on, so what waits there is seen. */
function openGround(room: Room): Room {
	let world = room.world!;
	return {
		...room,
		world: { ...world, ground: world.ground.map((row) => row.replaceAll('"', "#")) },
	};
}

/**
 * Puts the animal on a floor walked for the first time in a trip, while the character has none. It prefers a
 * room without the traps of the style, and ground where the grass does not cover it.
 */
export function placeAnimal(seed: number, progress: Progress, { floor, rooms }: Made): void {
	let { mounts } = progress;
	mounts.waiting = mounts.waiting.filter((one) => one.floor !== floor);
	if (floor < MET_FROM || mountOf(progress) !== null) return;
	if (isCity(floor) || hasBoss(floor) || hasSafeZone(floor) || isThreshold(floor)) return;
	let random = createRandom(seed).derive(`animal-${floor}`);
	let taken = takenOn(progress, floor);
	let shelters = random
		.shuffle(withoutHall(rooms).filter(isShelter))
		.filter(({ id }) => !taken.includes(id));
	let plain = shelters.filter(({ world }) => world!.detail === null);
	for (let room of [...[...plain, ...shelters].map(openGround), ...shelters]) {
		let spot = findQuietSpot(room, random);
		if (spot === null) continue;
		mounts.waiting.push({ kind: "capybara", floor, room: room.id, x: spot.x, y: spot.y });
		return;
	}
}

/** The animal that waits in a room, or null. */
export function animalIn(
	{ floor, place, progress }: Pick<Game, "floor" | "place" | "progress">,
	{ id }: Pick<Room, "id">,
): WaitingMount | null {
	if (place !== "floor" || mountOf(progress) !== null) return null;
	return progress.mounts.waiting.find((one) => one.floor === floor && one.room === id) ?? null;
}

/** What the button finds of the animal that waits in a room. */
export function animalsIn(game: Game, room: Room): WorldFixture[] {
	let animal = animalIn(game, room);
	return animal === null ? [] : [{ kind: "animal", x: animal.x, y: animal.y }];
}

/** Calms the animal of the room, which carries the character from that moment on. */
export function calmAnimal(game: Game): void {
	let { hero, progress, room } = game;
	let animal = animalIn(game, room);
	if (animal === null) return;
	let { kind, x, y } = animal;
	progress.mounts = { found: [...progress.mounts.found, kind], waiting: [] };
	Object.assign(hero, { x, y, guard: null, mount: { ...restedMount(kind), isRidden: true } });
	game.emit("mounted", hero);
	game.emit("mount-found", hero);
}
