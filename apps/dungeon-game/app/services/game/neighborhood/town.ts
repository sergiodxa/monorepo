/**
 * How the town looks and where its people stand with the time that passed: the stage of the inn, the feast
 * of the day and the sets in sight. Everybody else keeps to their own corner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HomeStage } from "../economy/state";
import type { InnStage } from "../inn";
import type { Person, Progress, Room, Townsperson, Vector } from "../types";

import { stageOf } from "../homes";
import { innStage } from "../inn";
import { standingOn } from "../movement";
import { escortOf } from "../requests/escorts";
import { BUILDINGS, POSTS } from "../town";

import type { KeepsakeId, PlaceId } from "./state";

import { hostsOf, isFeast } from "./feast";
import { HOUSES, OWNERS, placesOpened, placeState } from "./places";
import { INNKEEPER } from "./sayings";
import { FEAST_PLACES } from "./square";

/** Everything that changes in the picture of the town. */
export interface TownLook {
	home: HomeStage;
	inn: InnStage;
	/** Whoever brought something to the feast of today, or null on any other day. */
	feast: ReadonlyArray<Townsperson> | null;
	/** The sets in sight. */
	whole: ReadonlyArray<KeepsakeId>;
	/** The places somebody opened. */
	places: ReadonlyArray<PlaceId>;
	/** Whether the ranch is where the workshop was. */
	isRanch: boolean;
}

/** The look of the town the character is in. */
export function lookOf({ progress, room }: { progress: Progress; room: Room }): TownLook {
	return {
		home: stageOf(room),
		inn: innStage(progress),
		feast: room.isFeast === true ? hostsOf(progress) : null,
		whole: progress.neighborhood.whole,
		places: placesOpened(progress),
		isRanch: room.isRanch === true,
	};
}

/** The door of the inn. */
const DOOR = BUILDINGS.find(({ id }) => id === "inn")!;

/** Where people stand by the inn, from its door, in tiles, the innkeeper first. */
const AT_THE_INN = [
	{ x: 2, y: 4 },
	{ x: -3, y: 4 },
	{ x: -5, y: 4 },
	{ x: 4, y: 3 },
] as const;

/** How many people are at the door at each stage, with the innkeeper. */
const VISITORS: Readonly<Record<InnStage, number>> = { closed: 0, repairs: 0, open: 2, lit: 4 };

/** The adventurers in the street who live the closest to a door, by how far they are from it. */
function closestTo(people: ReadonlyArray<Person>, { column, row }: typeof DOOR): Person[] {
	let away = ({ id }: Person) => {
		let post = POSTS[id as Townsperson];
		return Math.hypot(post.column - column, post.row - row);
	};
	return people.filter(({ id }) => id.startsWith("adventurer-")).sort((a, b) => away(a) - away(b));
}

/** Where the barber waits for somebody to come in, from the door of the shop, in tiles. */
const AT_THE_SHOP = { x: 2, y: 1 } as const;

/** Where the barber spends a day the shop is open, or null on any other. */
function besideTheShop(progress: Progress): Vector | null {
	if (placeState(progress, "barber") !== "open") return null;
	let { door, row, rows } = BUILDINGS.find(({ id }) => id === HOUSES.barber)!;
	return standingOn(door + AT_THE_SHOP.x, row + rows - 1 + AT_THE_SHOP.y);
}

/** Where today has people away from their own corner. */
function placesToday(
	people: ReadonlyArray<Person>,
	progress: Progress,
): ReadonlyMap<Person["id"], Vector> {
	let places = new Map<Person["id"], Vector>();
	if (isFeast(progress.day)) {
		let hosts: ReadonlyArray<Person["id"]> = hostsOf(progress);
		let guests = people.filter(({ id }) => id.startsWith("neighbor-") || hosts.includes(id));
		for (let [index, { id }] of guests.entries()) {
			let place = FEAST_PLACES[index];
			if (place !== undefined) places.set(id, standingOn(place.column, place.row));
		}
		return places;
	}
	let shop = besideTheShop(progress);
	if (shop !== null) places.set(OWNERS.barber, shop);
	let count = VISITORS[innStage(progress)];
	if (count === 0) return places;
	let innkeeper = people.filter(({ id }) => id === INNKEEPER);
	for (let [index, { id }] of [...innkeeper, ...closestTo(people, DOOR)]
		.slice(0, count)
		.entries()) {
		let { x, y } = AT_THE_INN[index]!;
		places.set(id, standingOn(DOOR.door + x, DOOR.row + y - 1));
	}
	return places;
}

/** Has everybody in the streets where they spend today, as the character comes out. Whoever waits to be taken down stays at the entrance. */
export function settlePlaces(people: ReadonlyArray<Person>, progress: Progress): void {
	let places = placesToday(people, progress);
	let waiting = escortOf(progress)?.goal.who;
	for (let person of people) {
		if (!(person.id in POSTS) || person.id === waiting) continue;
		let { column, row } = POSTS[person.id as Townsperson];
		let post = places.get(person.id) ?? standingOn(column, row);
		if (person.post.x === post.x && person.post.y === post.y) continue;
		Object.assign(person, post, { post, goal: null });
	}
}
