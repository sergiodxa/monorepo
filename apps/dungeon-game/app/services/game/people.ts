/**
 * The people of the town: they stroll around their own corner, stop to look about, and speak when
 * the character comes up to them. The character always has the right of way, so nobody can close a
 * lane or a door.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Game } from "./engine";
import type { Facing, Person, Townsperson, Vector } from "./types";

import { PEOPLE } from "./balance";
import { directionTo, FACINGS, facingOf } from "./combat";
import { TILE } from "./floor";
import { isOutOfTheWay } from "./guildmates/gathering";
import { move, standingOn, wayTo } from "./movement";
import { isInTheOpen, POSTS } from "./town";
import { keepPraying } from "./worshippers";

/** The ways someone can look while they stand. */
const LOOKS: ReadonlyArray<Facing> = ["down", "left", "right", "up"];

/** The longest walk before someone gives up on where they were going, in seconds. */
const LONGEST_WALK = 9;

/** How often someone looks another way instead of walking off, and the tries to find a free spot. */
const HABITS = { looks: 0.35, tries: 12 } as const;

/** Everyone at their post, each about to do something at a different moment. */
export function createPeople(random: SeededRandom): Person[] {
	return (Object.keys(POSTS) as Townsperson[]).map((id) => {
		let { column, row } = POSTS[id];
		let post = standingOn(column, row);
		return {
			id,
			...post,
			post,
			facing: random.pick(LOOKS)!,
			moving: false,
			walked: 0,
			talking: false,
			goal: null,
			pause: random.float(0, PEOPLE.pause.to),
		};
	});
}

/** Moves someone a distance in a direction, and answers whether they got anywhere. */
function walk(game: Game, person: Person, direction: Vector, distance: number): boolean {
	let { x, y } = person;
	move(game.room, person, { x: direction.x * distance, y: direction.y * distance });
	let walked = Math.hypot(person.x - x, person.y - y);
	person.walked += walked;
	person.moving = walked > distance * 0.1;
	return person.moving;
}

/** Whether someone can stay at a point: in plain sight, and clear of the doors and of what is used there. */
function canStay(game: Game, at: Vector): boolean {
	return game.place === "town" ? isInTheOpen(game.room, at) : isOutOfTheWay(game, at);
}

/** A place near someone's post where they are in sight, away from doors and from everyone else. */
function pickGoal(game: Game, person: Person, random: SeededRandom): Vector | null {
	let { post } = person;
	for (let i = 0; i < HABITS.tries; i++) {
		let turn = random.float(0, Math.PI * 2);
		let distance = random.float(TILE, PEOPLE.stroll);
		let goal = {
			x: post.x + Math.cos(turn) * distance,
			y: post.y + Math.sin(turn) * distance,
		};
		let isTaken = [...game.people, game.hero].some(
			(other) =>
				other !== person && Math.hypot(other.x - goal.x, other.y - goal.y) < PEOPLE.space * 2,
		);
		if (!isTaken && canStay(game, goal)) return goal;
	}
	return null;
}

/**
 * Steps out of the character's way: to the side they are already on, or to the other one when that
 * is closed. Someone with nowhere to go lets the character through.
 */
function stepAside(game: Game, person: Person, seconds: number): boolean {
	let { hero } = game;
	if (Math.hypot(person.x - hero.x, person.y - hero.y) >= PEOPLE.space) return false;
	let front = FACINGS[hero.facing];
	let away = directionTo(hero, person);
	let side = front.x * away.y - front.y * away.x >= 0 ? 1 : -1;
	for (let turn of [side, -side]) {
		let aside = { x: -front.y * turn + away.x * 0.5, y: front.x * turn + away.y * 0.5 };
		let length = Math.hypot(aside.x, aside.y);
		if (length === 0) continue;
		let direction = { x: aside.x / length, y: aside.y / length };
		if (walk(game, person, direction, PEOPLE.aside * seconds)) return true;
	}
	return false;
}

/** Strolls, stands or looks around, whichever comes next. */
function stroll(game: Game, person: Person, random: SeededRandom, seconds: number): void {
	person.pause -= seconds;
	if (person.goal !== null) {
		let left = Math.hypot(person.goal.x - person.x, person.goal.y - person.y);
		if (left > 2 && person.pause > 0) {
			let way = wayTo(game.room, person, person.goal);
			person.facing = facingOf(way);
			walk(game, person, way, PEOPLE.speed * seconds);
			return;
		}
		person.goal = null;
		person.pause = random.float(PEOPLE.pause.from, PEOPLE.pause.to);
	}
	if (person.pause > 0) return;
	if (person.waits === true) {
		let { post } = person;
		person.goal = Math.hypot(post.x - person.x, post.y - person.y) > 2 ? post : null;
	} else if (!random.bool(HABITS.looks)) person.goal = pickGoal(game, person, random);
	if (person.goal === null) person.facing = random.pick(LOOKS)!;
	person.pause =
		person.goal === null ? random.float(PEOPLE.pause.from, PEOPLE.pause.to) : LONGEST_WALK;
}

/**
 * Advances everyone around by one step: they stroll, and in the church they pray. Someone the character
 * pushed in front of a door or a counter walks back to their own corner.
 */
export function stepPeople(game: Game, random: SeededRandom, seconds: number): void {
	for (let person of game.people) {
		person.moving = false;
		if (person.talking) {
			person.facing = facingOf(directionTo(person, game.hero));
			stepAside(game, person, seconds);
		} else if (stepAside(game, person, seconds)) {
			let isInTheWay = game.building !== "church" && !canStay(game, person);
			person.goal = isInTheWay ? person.post : null;
			person.pause = isInTheWay ? LONGEST_WALK : PEOPLE.pause.from;
		} else if (game.building === "church") keepPraying(game, person, seconds);
		else stroll(game, person, random, seconds);
	}
}
