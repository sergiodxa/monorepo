/**
 * What the requests under way put on the floors: the foe somebody asked about, with its name over it, and the
 * things and people that wait to be found. A floor without any stays exactly as its seed made it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Foe, Progress, Room, Vector } from "../types";
import type { WorldFixture } from "../world/types";

import { furnishFloor } from "../floors";
import { createFoe } from "../foes/create";
import { mindOf } from "../foes/mind";
import { SPECIES } from "../foes/species";
import { hasName, isAwake } from "../foes/state";
import { pickTraits, traitsOn } from "../foes/traits";
import { missionRooms } from "../growing";
import { isOutOfTheWay } from "../guildmates/gathering";
import { findQuietSpot } from "../guildmates/quiet";
import { standingOn } from "../movement";
import { keepsakesIn } from "../neighborhood/keepsakes";
import { RIVALS } from "../rivals/balance";
import { roomFor, spotFor } from "../rivals/rivals";
import { withoutHall } from "../world/halls";

import type { Request, RequestGoal, Spot, TakenRequest } from "./state";

/** The rooms nobody loses anything in. */
export const KEPT: ReadonlySet<string | undefined> = new Set([
	"champion",
	"boss",
	"threshold",
	"court",
	"sanctuary",
	"lair",
]);

/** A request about a foe. */
type Hunt = TakenRequest & { goal: Extract<RequestGoal, { kind: "foe" }> };

/** Whether a request is about a foe that still stands. */
function isHunt(request: TakenRequest): request is Hunt {
	return request.goal.kind === "foe" && !request.isDone;
}

/** The luck of one request, which is the same however often its floor is made. */
function luckOf(seed: number, { id }: Pick<Request, "id">): SeededRandom {
	return createRandom(seed).derive(id);
}

/** The request a foe was asked about in, or null for any other foe. */
export function requestOfFoe(
	{ requests }: Pick<Progress, "requests">,
	foe: Pick<Foe, "request">,
): Hunt | null {
	if (foe.request === undefined) return null;
	return requests.taken.filter(isHunt).find(({ id }) => id === foe.request) ?? null;
}

/** A foe somebody asked about: a strong one of its species, with the traits a champion of its floor has. */
export function raiseWanted(seed: number, request: Hunt, id: number, at: Vector): Foe {
	let { floor, goal } = request;
	let { species } = goal;
	let traits = pickTraits(luckOf(seed, request).derive("traits"), species, traitsOn(floor));
	let foe = createFoe(id, species, at, { floor, strong: true, traits });
	let [{ life: lives }] = RIVALS.ranks;
	let life = SPECIES[species].keeps === undefined ? lives.near : lives.far;
	foe.life = life;
	foe.request = request.id;
	Object.assign(mindOf(foe), { life, whole: life, hidden: false });
	return foe;
}

/**
 * Puts on a floor every foe asked about there, each in the place of the common foes of one room, whose doors
 * stay open. The rooms of missions, rivals, veterans, wanderers, champions and bosses stay theirs, and so does the one
 * the character is in.
 */
export function placeWanted(
	seed: number,
	progress: Progress,
	{ floor, rooms }: { floor: number; rooms: Room[] },
	current?: number,
): void {
	let here = progress.requests.taken.filter(isHunt).filter((one) => one.floor === floor);
	let missing = here.filter(({ id }) =>
		rooms.every(({ foes }) => foes.every(({ request }) => request !== id)),
	);
	if (missing.length === 0) return;
	let taken = new Set(missionRooms(seed, progress, { floor, rooms }));
	if (current !== undefined) taken.add(current);
	for (let { foes, id } of rooms) {
		if (foes.some(hasName)) taken.add(id);
	}
	for (let request of missing) {
		let random = luckOf(seed, request).derive("room");
		let room = roomFor(rooms, random.int(1, Math.max(1, withoutHall(rooms).length - 1)), taken);
		if (room === undefined) continue;
		taken.add(room.id);
		room.foes = room.foes.filter(({ rare }) => rare);
		if (room.world !== undefined) room.world.shut = false;
		let id = room.foes.reduce((most, foe) => Math.max(most, foe.id), 0) + 1;
		let middle = { x: 160, y: 96, species: request.goal.species };
		room.foes.push(raiseWanted(seed, request, id, spotFor(room, middle)));
	}
}

/**
 * Brings the floor the character is on up to date with what they said yes or no to on it. A foe already
 * fighting them stays, whatever they decided.
 */
export function followWanted(game: Game): void {
	let { current, floor, place, progress, rooms, seed } = game;
	if (place !== "floor") return;
	for (let room of rooms) {
		room.foes = room.foes.filter(
			(foe) =>
				foe.request === undefined ||
				requestOfFoe(progress, foe) !== null ||
				(room.id === current && isAwake(foe)),
		);
	}
	placeWanted(seed, progress, { floor, rooms }, current);
}

/** Whether a request sends the character to a room: its foe stands there, or something waits. */
export function isAskedAbout(
	game: Pick<Game, "floor" | "place" | "progress">,
	room: Room,
): boolean {
	return (
		awaitedIn(game, room).length > 0 ||
		keepsakesIn(game, room).length > 0 ||
		room.foes.some((foe) => requestOfFoe(game.progress, foe) !== null)
	);
}

/** The places of the first room of a safe zone or a city that are clear of its doors and stalls. */
function clearPlaces(room: Room): Vector[] {
	let services = room.world?.fixtures ?? [];
	let tiles = room.tiles.flatMap((row, line) =>
		Array.from(row, (_, column) => standingOn(column, line)),
	);
	return tiles.filter((tile) => isOutOfTheWay({ room, services }, tile));
}

/**
 * Where whoever waits in a safe zone stands: their place, or the closest clear one when it was given while
 * the services of the room were somewhere else.
 */
function clearedFrom(room: Room, { x, y }: Vector): Vector {
	let services = room.world?.fixtures ?? [];
	if (room.world?.kind !== "safe" || isOutOfTheWay({ room, services }, { x, y })) return { x, y };
	let away = (at: Vector) => Math.hypot(at.x - x, at.y - y);
	return clearPlaces(room).reduce((best, at) => (away(at) < away(best) ? at : best));
}

/** One of the clear places of the first room of a safe zone or a city. */
function spotInHaven(room: Room, random: SeededRandom): Spot | null {
	let free = clearPlaces(room);
	return free.length === 0 ? null : { room: room.id, ...random.pick(free) };
}

/**
 * Where what a request is about waits on its floor: whoever gets something, in its first room, and what was
 * lost, in a quiet room or else in any other. Null for what nobody has to look for in a place.
 */
export function spotOf(seed: number, progress: Progress, request: Request): Spot | null {
	let { floor, goal } = request;
	if (goal.kind === "foe" || goal.kind === "bring" || goal.kind === "escort") return null;
	let rooms = furnishFloor(seed, progress, floor);
	let random = luckOf(seed, request).derive("spot");
	if (goal.kind === "deliver") return spotInHaven(rooms[0]!, random);
	let taken = [
		progress.guildmates.lost?.floor === floor ? progress.guildmates.lost.room : -1,
		...progress.requests.taken.flatMap((one) =>
			one.floor === floor ? (one.spot?.room ?? []) : [],
		),
	];
	let others = withoutHall(rooms).filter(
		({ id, world }) => id !== 0 && !taken.includes(id) && !KEPT.has(world?.kind),
	);
	let isQuiet = ({ world }: Room) => world?.kind === "quiet";
	let places = [
		...random.shuffle(others.filter(isQuiet)),
		...random.shuffle(others.filter((room) => !isQuiet(room))),
	];
	for (let room of places) {
		let spot = findQuietSpot(room, random);
		if (spot !== null) return { room: room.id, ...spot };
	}
	return null;
}

/**
 * What the requests have waiting in a room. Something found is gone from its place, and Teo goes home once
 * he is told, while whoever got something is still there.
 */
export function awaitedIn(
	{ floor, place, progress }: Pick<Game, "floor" | "place" | "progress">,
	room: Room,
): WorldFixture[] {
	if (place !== "floor") return [];
	return progress.requests.taken.flatMap(
		({ floor: on, goal, id, isDone, spot }): WorldFixture[] => {
			if (on !== floor || spot === null || spot.room !== room.id) return [];
			if (isDone && goal.kind !== "deliver") return [];
			let holds = goal.kind === "find" ? ("thing" as const) : ("person" as const);
			return [{ kind: "awaited", request: id, holds, ...clearedFrom(room, spot) }];
		},
	);
}
