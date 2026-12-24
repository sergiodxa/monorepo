/**
 * The adventurers who pray in the church on some days, each before their own god's statue. They leave
 * the altar free for the character, let them through, and go back to their prayer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Person, Vector } from "./types";

import { PEOPLE } from "./balance";
import { CHURCH_DOOR, createChurch } from "./church";
import { facingOf } from "./combat";
import { whoPrays, WORSHIPS } from "./economy/adventurers";
import { move, wayTo } from "./movement";

/** Where someone prays, from the place an altar is used from: two steps into the aisle, short of its carpet and clear of the columns. */
const BESIDE: Readonly<Vector> = { x: 32, y: 8 };

/** The way somebody faces in their place: to the statues of the side they are on. */
function devotionOf({ x }: Vector): Person["facing"] {
	return x < CHURCH_DOOR.x ? "left" : "right";
}

/** Who is in the church on a day, each in their place and turned to their god. */
export function createWorshippers(seed: number, day: number): Person[] {
	let { fixtures } = createChurch();
	return whoPrays(seed, day).flatMap((id): Person[] => {
		let altar = fixtures.find(({ god }) => god === WORSHIPS[id]);
		if (altar === undefined) return [];
		let into = altar.faces === "left" ? -BESIDE.x : BESIDE.x;
		let post = { x: altar.x + into, y: altar.y + BESIDE.y };
		return [
			{
				id,
				...post,
				post,
				facing: devotionOf(post),
				moving: false,
				walked: 0,
				talking: false,
				goal: null,
				pause: 0,
			},
		];
	});
}

/** The people of the streets on a day, without those who are in the church. */
export function strollersOn(people: Person[], seed: number, day: number): Person[] {
	let praying: ReadonlyArray<string> = whoPrays(seed, day);
	return people.filter(({ id }) => !praying.includes(id));
}

/** Prays in their place, or walks back to it once the character has left it free. */
export function keepPraying(game: Game, person: Person, seconds: number): void {
	let { hero, room } = game;
	let { post } = person;
	let isHome = Math.hypot(post.x - person.x, post.y - person.y) <= 1;
	let isTaken = Math.hypot(post.x - hero.x, post.y - hero.y) < PEOPLE.space * 1.5;
	if (isHome || isTaken) {
		person.facing = devotionOf(post);
		return;
	}
	let way = wayTo(room, person, post);
	person.facing = facingOf(way);
	person.moving = true;
	person.walked += PEOPLE.speed * seconds;
	move(room, person, { x: way.x * PEOPLE.speed * seconds, y: way.y * PEOPLE.speed * seconds });
}
