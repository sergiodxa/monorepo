/**
 * How an animal nobody rides moves about its room while it is met: where it would step, a step of it towards a
 * point, and how it pushes somebody away. All of them ask here, so nobody ends on spikes, in the water or through a door.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Hero, Room, Vector } from "../types";

import { DRAGGED } from "../balance";
import { directionTo } from "../combat";
import { fits, move } from "../movement";
import { sizeOf, TILE } from "../world/geometry";
import { SAFE_GROUND } from "../world/groups";

import { EDGE } from "./balance";

/** How far apart two points are. */
export function between(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/** How far a place is from the closest side of its room, in pixels. */
function insideBy(room: Room, { x, y }: Vector): number {
	let { columns, rows } = sizeOf(room);
	return Math.min(x, y, columns * TILE - x, rows * TILE - y);
}

/** Whether an animal would step there: dry ground, with nothing sharp, and no closer to a door than it was. */
export function isGood(room: Room, from: Vector, at: Vector): boolean {
	if (insideBy(room, at) < Math.min(EDGE, insideBy(room, from))) return false;
	let [column, row] = [Math.floor(at.x / TILE), Math.floor((at.y - 1) / TILE)];
	return fits(room, at) && SAFE_GROUND.includes(room.world?.ground[row]?.[column] ?? ".");
}

/** Whether an animal would go all the way to a point in a straight line. */
export function isClear(room: Room, from: Vector, to: Vector): boolean {
	let steps = Math.ceil(between(from, to) / 4);
	for (let index = 1; index <= steps; index++) {
		let share = index / steps;
		let at = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
		if (!isGood(room, from, at)) return false;
	}
	return true;
}

/** Takes an animal some pixels along a way, and never past the point it goes to. It answers whether it got there. */
export function stepTo(
	room: Room,
	animal: Vector,
	goal: Vector,
	way: Vector,
	pixels: number,
): boolean {
	let left = between(animal, goal);
	if (left <= pixels) {
		Object.assign(animal, { x: goal.x, y: goal.y });
		return true;
	}
	move(room, animal, { x: way.x * pixels, y: way.y * pixels });
	return false;
}

/** How many ways an animal looks before it runs. */
const WAYS = 16;

/** How close to the character one that runs never passes, in pixels. */
const BERTH = 22;

/**
 * The way that leaves an animal the furthest from the character after one dash, without going through them. In a
 * corner it comes back past them, and it only stays when there is nowhere to run.
 */
export function wayOut(
	{ hero, room }: Pick<Game, "hero" | "room">,
	from: Vector,
	{ dash, least, speed }: Readonly<Record<"dash" | "least" | "speed", number>>,
): Vector {
	let best = { x: 0, y: 0 };
	let furthest = 0;
	for (let index = 0; index < WAYS; index++) {
		let turn = (index / WAYS) * Math.PI * 2;
		let way = { x: Math.cos(turn), y: Math.sin(turn) };
		let end = { x: from.x, y: from.y };
		for (let far = 4; far <= speed * dash; far += 4) {
			let next = { x: from.x + way.x * far, y: from.y + way.y * far };
			if (!isGood(room, from, next) || between(next, hero) < BERTH) break;
			end = next;
		}
		if (between(from, end) < least || between(end, hero) <= furthest) continue;
		best = way;
		furthest = between(end, hero);
	}
	return best;
}

/** Runs along a way for one step, answering whether something stopped it. */
export function dashOn(room: Room, animal: Vector, { x, y }: Vector, pixels: number): boolean {
	let by = { x: x * pixels, y: y * pixels };
	return (
		!isGood(room, animal, { x: animal.x + by.x, y: animal.y + by.y }) || move(room, animal, by)
	);
}

/** Whether the character is in the middle of a blow. */
export function isStriking({ action }: Pick<Hero, "action">): boolean {
	return action.kind === "swing" || action.kind === "spin";
}

/** Whether the character is doing something an animal hears: running, dodging or striking. */
export function isLoud({ hero, running }: Pick<Game, "hero" | "running">): boolean {
	let isRushing = hero.action.kind === "dodge" || hero.action.kind === "ram";
	return (running && hero.moving) || isRushing || isStriking(hero);
}

/** Pushes the character away from an animal, without a wound, as far as the ground there is safe. */
export function pushAway({ hero, room }: Game, from: Vector, far: number): void {
	let { x, y } = directionTo(from, hero);
	let safe = 0;
	while (safe < far) {
		let next = safe + 4;
		if (!isGood(room, hero, { x: hero.x + x * next, y: hero.y + y * next })) break;
		safe = next;
	}
	let speed = safe / DRAGGED.time;
	hero.dragged = { way: { x: x * speed, y: y * speed }, left: DRAGGED.time };
}
