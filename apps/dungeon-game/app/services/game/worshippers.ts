/**
 * The adventurers who pray in the church on some days, side by side before its statue. They leave the way
 * free for the character, let them through, and go back to their prayer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Calendar } from "./guildmates/whereabouts";
import type { Person } from "./types";

import { PEOPLE } from "./balance";
import { PRAYER_SPOTS } from "./church";
import { facingOf } from "./combat";
import { whoPrays } from "./guildmates/whereabouts";
import { move, wayTo } from "./movement";

/** Who is in the church on a day, each in their place and turned to the statue; never whoever is absent. */
export function createWorshippers(
	seed: number,
	day: number,
	from: Partial<Calendar> = {},
): Person[] {
	return whoPrays(seed, day, from).flatMap((id, index): Person[] => {
		let post = PRAYER_SPOTS[index];
		if (post === undefined) return [];
		return [
			{
				id,
				...post,
				post,
				facing: "up",
				moving: false,
				walked: 0,
				talking: false,
				goal: null,
				pause: 0,
			},
		];
	});
}

/** Prays in their place, or walks back to it once the character has left it free. */
export function keepPraying(game: Game, person: Person, seconds: number): void {
	let { hero, room } = game;
	let { post } = person;
	let isHome = Math.hypot(post.x - person.x, post.y - person.y) <= 1;
	let isTaken = Math.hypot(post.x - hero.x, post.y - hero.y) < PEOPLE.space * 1.5;
	if (isHome || isTaken) {
		person.facing = "up";
		return;
	}
	let way = wayTo(room, person, post);
	person.facing = facingOf(way);
	person.moving = true;
	person.walked += PEOPLE.speed * seconds;
	move(room, person, { x: way.x * PEOPLE.speed * seconds, y: way.y * PEOPLE.speed * seconds });
}
