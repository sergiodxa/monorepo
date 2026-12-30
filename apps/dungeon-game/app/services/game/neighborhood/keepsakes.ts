/**
 * The things a neighbor collects: four of one kind, which wait below one at a time. They never take room in
 * the bag nor the place of anything else, and the whole set stays in sight in the town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { PersonId, Progress, Room, Townsperson } from "../types";
import type { WorldFixture } from "../world/types";

import { expeditions } from "../economy/expedition";
import { furnishFloor } from "../floors";
import { findQuietSpot } from "../guildmates/quiet";
import { moveReputation } from "../reputation";
import { KEPT } from "../requests/placing";
import { withoutHall } from "../world/halls";
import { isCity, isThreshold } from "../world/strata";

import type { KeepsakeHunt, KeepsakeId } from "./state";

import { KEEPSAKES } from "./balance";
import { noteHelped } from "./feast";
import { KEEPSAKE_IDS } from "./state";

/** Who asks for each set. */
export const COLLECTORS = {
	bells: "neighbor-6",
	plates: "neighbor-2",
	lamps: "neighbor-4",
} as const satisfies Record<KeepsakeId, Townsperson>;

/** The set somebody would ask for today, or null. One is looked for at a time. */
export function wishOf({ day, deepest, neighborhood, registered }: Progress): KeepsakeId | null {
	let { hunt, since, whole } = neighborhood;
	if (!registered || deepest < KEEPSAKES.since || hunt !== null || day < since) return null;
	return KEEPSAKE_IDS.find((id) => !whole.includes(id)) ?? null;
}

/** What shows over somebody because of the things they collect: they would ask, or the set is whole. */
export function keepsakeSign(progress: Progress, person: PersonId): "asks" | "due" | null {
	let { hunt } = progress.neighborhood;
	if (hunt !== null) {
		return hunt.next === null && COLLECTORS[hunt.set] === person ? "due" : null;
	}
	let wish = wishOf(progress);
	return wish !== null && COLLECTORS[wish] === person ? "asks" : null;
}

/** The rooms of a floor where something else already waits. */
function takenOn({ guildmates, requests }: Progress, floor: number): number[] {
	let { lost } = guildmates;
	return [
		...(lost?.floor === floor ? [lost.room] : []),
		...requests.taken.flatMap((one) => (one.floor === floor ? (one.spot?.room ?? []) : [])),
	];
}

/**
 * Where the next one of a set waits: in a quiet room when the floor has one, on a floor the character has
 * reached and away from the one before. Null when no floor has a place for it.
 */
function hide(
	{ progress, seed }: Pick<Game, "progress" | "seed">,
	{ found, set }: Pick<KeepsakeHunt, "found" | "set">,
	before = 0,
): KeepsakeHunt["next"] {
	let random = createRandom(seed).derive(`keepsake-${set}-${found}`);
	let from = Math.max(1, progress.deepest - KEEPSAKES.above);
	let floors = Array.from({ length: progress.deepest - from + 1 }, (_, step) => from + step);
	let fit = random.shuffle(floors.filter((floor) => !isCity(floor) && !isThreshold(floor)));
	fit.sort((a, b) => Number(a === before) - Number(b === before));
	for (let floor of fit) {
		let taken = takenOn(progress, floor);
		let rooms = withoutHall(furnishFloor(seed, progress, floor)).filter(
			({ id, world }) => id !== 0 && !taken.includes(id) && !KEPT.has(world?.kind),
		);
		let shuffled = random.shuffle(rooms);
		let isQuiet = ({ world }: Room) => world?.kind === "quiet";
		for (let room of [...shuffled.filter(isQuiet), ...shuffled.filter((one) => !isQuiet(one))]) {
			let spot = findQuietSpot(room, random);
			if (spot !== null) return { floor, room: room.id, ...spot };
		}
	}
	return null;
}

/** What waits in a room for whoever collects it, or nothing. */
export function keepsakesIn(
	{ floor, place, progress }: Pick<Game, "floor" | "place" | "progress">,
	room: Pick<Room, "id">,
): WorldFixture[] {
	let next = progress.neighborhood.hunt?.next ?? null;
	if (place !== "floor" || next === null) return [];
	if (next.floor !== floor || next.room !== room.id) return [];
	return [{ kind: "keepsake", x: next.x, y: next.y }];
}

/** Picks up the one that waits, and tells where the next one is. */
export function takeKeepsake(game: Game): void {
	let { hero, progress } = game;
	let { hunt } = progress.neighborhood;
	if (hunt === null || hunt.next === null) return;
	let { floor } = hunt.next;
	hunt.found++;
	hunt.next = hunt.found < KEEPSAKES.count ? hide(game, hunt, floor) : null;
	if (hunt.next === null) hunt.found = KEEPSAKES.count;
	game.emit("keepsake", hero, { keepsakes: { ...hunt } });
}

/** Answers what a neighbor asked for. A no costs nothing, and they ask again another day. */
export function answerKeepsake(game: Game, isYes: boolean): void {
	let { encounter, people, progress } = game;
	if (encounter?.kind !== "keepsake") return;
	let { set } = encounter;
	let { neighborhood } = progress;
	game.encounter = null;
	if (isYes) neighborhood.hunt = { set, found: 0, next: hide(game, { set, found: 0 }) };
	else neighborhood.since = progress.day + KEEPSAKES.again;
	let person = people.find(({ id }) => id === COLLECTORS[set]);
	if (person === undefined) return;
	person.talking = true;
	let says = isYes ? ("accepted" as const) : ("declined" as const);
	game.speech = { person: person.id, line: 0, town: { kind: "keepsake", set, says } };
	game.emit("talked", person);
	if (isYes) game.emit("request-answered", game.hero);
}

/** What a whole set pays today, in coins. */
export function keepsakePay({ deepest }: Pick<Progress, "deepest">): number {
	return expeditions(KEEPSAKES.pay, Math.max(1, deepest));
}

/** Hands a whole set over, which stays in sight from then on, and answers what was paid for it. */
export function handSetOver(progress: Progress, { set }: KeepsakeHunt): number {
	let { day, neighborhood } = progress;
	let pay = keepsakePay(progress);
	neighborhood.hunt = null;
	neighborhood.whole = [...neighborhood.whole, set];
	neighborhood.since = day + KEEPSAKES.rest;
	progress.coins += pay;
	moveReputation(progress, KEEPSAKES.reputation);
	noteHelped(progress, COLLECTORS[set]);
	return pay;
}
