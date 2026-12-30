/**
 * How whoever fights beside the character moves: after them, out of their way and apart from each other,
 * and what one of them can reach from where they stand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { directionTo, facingOf } from "../combat";
import { isAwake, isBeaten, isUnseen } from "../foes/state";
import { riddenBy } from "../mounts/riding";
import { move, wayTo } from "../movement";
import { wade } from "../world/conditions";
import { isInSight } from "../world/geometry";

import type { AllyAction, Teammate } from "./state";

import { CATCHES_UP, COMPANY, LEASH } from "./balance";
import { placeBeside } from "./company";
import { eventOf } from "./state";

/** How high over its feet an ally shoots, and the room its dart wants on each side, in pixels. */
export const DART_HEIGHT = 4;
const DART_LANE = 3;

/** Moves an ally, and counts its steps. Answers whether it met something solid. */
export function walk(
	game: Game,
	ally: Teammate,
	way: Vector,
	speed: number,
	seconds: number,
): boolean {
	let pace = ally.form.flies === true ? 1 : wade(game.room, ally);
	let far = speed * seconds * pace;
	ally.walked += far;
	return move(game.room, ally, { x: way.x * far, y: way.y * far }, { foe: true });
}

/** Starts something else. */
export function turnTo(ally: Teammate, action: AllyAction): void {
	ally.action = action;
}

/** How far apart two figures are. */
export function distanceOf(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/**
 * Whether an ally sees a foe and, if it shoots or rushes, has a clear lane there. A dart flies higher than the
 * feet of whoever shoots it, and meets the corner of a pillar that a look goes past.
 */
export function canReach({ room }: Game, ally: Teammate, foe: Foe): boolean {
	if (!isInSight(room, ally, foe)) return false;
	let { runs, shot } = ally.form;
	if (shot === undefined && runs === undefined) return true;
	let way = directionTo(ally, foe);
	let height = shot === undefined ? 0 : DART_HEIGHT;
	return [-DART_LANE, DART_LANE].every((side) => {
		let edge = ({ x, y }: Vector) => ({ x: x - way.y * side, y: y - height + way.x * side });
		return isInSight(room, edge(ally), edge(foe));
	});
}

/** Puts an ally that was left behind beside the character. */
export function catchUp(game: Game, ally: Teammate): void {
	Object.assign(ally, placeBeside(game, game.hero));
	Object.assign(ally, { stuck: 0, target: null });
	game.emit("ally-back", ally, eventOf(ally));
}

/** How many times faster somebody left behind goes, more while the character runs on an animal. */
function haste({ hero, running }: Game): number {
	return running && riddenBy(hero) !== null ? LEASH.gallops : LEASH.runs;
}

/** Goes after the character, faster the further they are, and waits near them. */
export function follow(
	game: Game,
	ally: Teammate,
	seconds: number,
	findWay: typeof wayTo = wayTo,
): void {
	let { hero, room } = game;
	let distance = distanceOf(ally, hero);
	if (distance <= COMPANY.near) {
		ally.stuck = 0;
		return;
	}
	let way = findWay(room, ally, hero);
	let { speed } = ally.form;
	let hurry = distance > LEASH.far ? haste(game) : 1;
	walk(game, ally, way, speed * hurry, seconds);
	ally.facing = facingOf(way);
	let isCloser = distanceOf(ally, hero) < distance - speed * seconds * 0.2;
	ally.stuck = isCloser || distance < LEASH.far ? 0 : ally.stuck + seconds;
	if (distance > CATCHES_UP.far || ally.stuck > CATCHES_UP.stuck) catchUp(game, ally);
}

/** Steps out of the character's way, to the side they are not walking to. */
export function stepAside(game: Game, ally: Teammate, seconds: number): void {
	let { hero } = game;
	if (distanceOf(ally, hero) >= COMPANY.aside) return;
	let away = directionTo(hero, ally);
	let { speed } = ally.form;
	if (walk(game, ally, away, speed, seconds)) {
		walk(game, ally, { x: -away.y, y: away.x }, speed, seconds);
	}
}

/** Keeps the allies from standing on top of each other. */
export function separate(game: Game, ally: Teammate): void {
	for (let other of game.allies) {
		if (other === ally) continue;
		let distance = distanceOf(ally, other);
		if (distance >= COMPANY.apart) continue;
		let away =
			distance === 0 ? { x: ally.form.speed % 2 ? 1 : -1, y: 0 } : directionTo(other, ally);
		let share = (COMPANY.apart - distance) / 4;
		move(game.room, ally, { x: away.x * share, y: away.y * share }, { foe: true });
	}
}

/** The nearest foe that fights and is closer to an ally than it likes, or null. */
export function nearestThreat({ room }: Game, ally: Teammate, keeps: number): Foe | null {
	let near = room.foes.filter(
		(foe) => isAwake(foe) && !isBeaten(foe) && !isUnseen(foe) && distanceOf(ally, foe) <= keeps,
	);
	return near.sort((one, other) => distanceOf(ally, one) - distanceOf(ally, other))[0] ?? null;
}
