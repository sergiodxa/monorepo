/**
 * What a foe throws: a thing that flies in an arc onto a place it marks and bursts there, or a weapon that comes
 * back to the hand that threw it. A blow or an arrow in time sends either one back at whoever threw it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Teammate } from "../allies/state";
import type { Game } from "../engine";
import type { FoeBlow } from "../last-blow";
import type { Foe, Room, Vector } from "../types";
import type { HitEffects } from "../weapons/effects";

import { sweepAllies } from "../allies/hits";
import { quarryOf } from "../allies/state";
import { directionTo } from "../combat";
import { isWall, sizeOf, TILE } from "../floor";
import { blowOf } from "../last-blow";
import { foreseenShot } from "../named/mythic-shields";

import type { ThrowMove } from "./moves";

import { mindOf } from "./mind";
import { isStronger, powerOf } from "./state";
import { strayBlow } from "./stray";

/** Something in the air, or lying with its fuse lit. Its position is the point of the floor under it. */
export interface Throw extends Vector {
	from: Vector;
	to: Vector;
	/** Seconds since it left the hand, or since it was sent back. */
	time: number;
	/** Seconds in the air, and the ones it lies on the floor before it bursts. */
	flies: number;
	fuse: number;
	/** How high it goes at the middle of its way. */
	height: number;
	/** How far its burst reaches, or how close it has to pass when it comes back to the hand. */
	radius: number;
	power: number;
	effects: HitEffects | null;
	by: FoeBlow;
	strong: boolean;
	/** The move that threw it, which tells what it looks like within its species. */
	move: string;
	/** Whether it is a weapon that comes back, and whether it is on its way. */
	comes: boolean;
	isBack: boolean;
	/** Whether the character sent it back, so it hurts foes and no longer them. */
	turned: boolean;
	/** Whether it has already hit the character on this way. */
	struck: boolean;
}

/** How close to the floor something has to be for a blow to reach it, how fast it goes back, and how far with nobody to go to. */
const BACK = { height: 16, speed: 230, least: 0.22, far: 96 } as const;

/** How close to a hand a weapon has to come to be caught, and how fast it goes back to it, in pixels and pixels each second. */
const CATCH = { near: 10, speed: 150 } as const;

/** How far around the character their body is reached. */
const BODY = 6;

/** The allies a weapon has already hit on each way, by the point that way began at. */
const REACHED = new WeakMap<Vector, Set<Teammate>>();

/** How high something thrown is right now, over the point of the floor under it. */
export function heightOf({ comes, flies, height, time }: Throw): number {
	if (comes) return height;
	let share = Math.min(1, time / flies);
	return 4 * height * share * (1 - share);
}

/** Whether the weapon a foe throws is out of its hand. */
export function isEmptyHanded({ throws = [] }: Room, foe: Foe): boolean {
	return throws.some(({ by, comes }) => comes && by.id === foe.id);
}

/** Throws at where whoever the foe goes for is standing. */
export function throwAt(game: Game, foe: Foe, move: ThrowMove): void {
	let { room } = game;
	let { x, y } = quarryOf(game, foe);
	let from = { x: foe.x, y: foe.y };
	let to = { x, y };
	let way = directionTo(from, to);
	let isBack = move.comes === true;
	if (isBack) to = reachOf(room, from, way, move.range.to);
	let flies = isBack ? Math.hypot(to.x - from.x, to.y - from.y) / CATCH.speed : move.flies;
	(room.throws ??= []).push({
		...from,
		from,
		to,
		time: 0,
		flies: Math.max(BACK.least, flies),
		fuse: move.fuse ?? 0,
		height: move.height ?? 0,
		radius: move.radius,
		power: powerOf(foe, move),
		effects: move.effects ?? null,
		by: blowOf(room, foe),
		strong: isStronger(foe),
		move: move.id,
		comes: isBack,
		isBack: false,
		turned: false,
		struck: false,
	});
	game.emit("shot", foe);
}

/** The farthest point of a way before a wall. */
function reachOf(room: Room, from: Vector, way: Vector, far: number): Vector {
	let to = { ...from };
	for (let gone = 0; gone < far; gone += TILE / 4) {
		let next = { x: from.x + way.x * gone, y: from.y + way.y * gone };
		if (isWall(room, next.x, next.y)) break;
		to = next;
	}
	return to;
}

/** The foe that threw something, while it stands and can be reached. */
function throwerOf({ room }: Game, { by }: Throw): Foe | null {
	return room.foes.find((foe) => foe.id === by.id) ?? null;
}

/** Sends a thing toward a point from where it is. */
function send(thing: Throw, to: Vector, speed: number): void {
	thing.from = { x: thing.x, y: thing.y };
	thing.to = { x: to.x, y: to.y };
	thing.time = 0;
	thing.struck = false;
	let far = Math.hypot(to.x - thing.x, to.y - thing.y);
	thing.flies = Math.max(BACK.least, far / speed);
}

/**
 * Sends back whatever is within reach of a blow, at whoever threw it, or along the blow when they are gone.
 * @returns whether there was anything to send.
 */
export function hitBack(game: Game, covers: (at: Vector) => boolean, direction: Vector): boolean {
	let sent = false;
	let { columns, rows } = sizeOf(game.room);
	for (let thing of game.room.throws ?? []) {
		if (thing.turned || heightOf(thing) > BACK.height || !covers(thing)) continue;
		let thrower = throwerOf(game, thing);
		let isThere = thrower !== null && !mindOf(thrower).hidden;
		let ahead = {
			x: Math.min((columns - 1) * TILE, Math.max(TILE, thing.x + direction.x * BACK.far)),
			y: Math.min((rows - 1) * TILE, Math.max(TILE * 3, thing.y + direction.y * BACK.far)),
		};
		send(thing, isThere ? thrower! : ahead, BACK.speed);
		thing.turned = true;
		game.emit("parried", thing);
		sent = true;
	}
	return sent;
}

/** Whether a foe can be reached by something sent back. */
function isInReach(foe: Foe, { radius, x, y }: Throw): boolean {
	return !mindOf(foe).hidden && Math.hypot(foe.x - x, foe.y - y) <= radius;
}

/** Bursts where it lies: over the foes once it was sent back, and over the character and their allies otherwise. */
function burst(game: Game, thing: Throw): void {
	let { effects, power, radius, strong, by } = thing;
	let { hero } = game;
	game.emit("burst", thing, { radius });
	if (thing.turned) {
		for (let foe of game.room.foes.slice()) {
			if (isInReach(foe, thing)) game.returnHit(foe, directionTo(foe, thing));
		}
		return;
	}
	let covers = (one: Vector) => Math.hypot(one.x - thing.x, one.y - thing.y) <= radius;
	let thrower = throwerOf(game, thing);
	if (thrower !== null)
		strayBlow(game, thrower, thing, { covers, way: (one) => directionTo(thing, one) });
	sweepAllies(
		game,
		covers,
		(ally) => ({ power, direction: directionTo(thing, ally) }),
		thrower ?? undefined,
	);
	if (!covers(hero)) return;
	let direction = directionTo(thing, hero);
	game.strikeHero({ power, direction, strong, by, ...(effects === null ? {} : { effects }) });
}

/** Hits the allies a weapon passes by, once each on every way, and the foes when a deceived one threw it. */
function passBy(game: Game, thing: Throw, thrower: Foe | null): void {
	let direction = directionTo(thing.from, thing.to);
	let covers = (one: Vector) => Math.hypot(one.x - thing.x, one.y - thing.y) <= thing.radius + BODY;
	let reached = REACHED.get(thing.from) ?? new Set<Teammate>();
	REACHED.set(thing.from, reached);
	sweepAllies(
		game,
		(ally) => covers(ally) && !reached.has(ally),
		(ally) => {
			reached.add(ally);
			return { power: thing.power, direction };
		},
		thrower ?? undefined,
	);
	if (thrower !== null) strayBlow(game, thrower, thing.from, { covers, way: () => direction });
}

/**
 * Moves a weapon that comes back, which hits once on each way; a block in time sends it back.
 * @returns whether it is still out of the hand.
 */
function fly(game: Game, thing: Throw): boolean {
	let thrower = throwerOf(game, thing);
	let { hero } = game;
	let { by, effects, power, radius, strong } = thing;
	if (thing.turned) {
		let hit = game.room.foes.find((foe) => isInReach(foe, thing));
		if (hit !== undefined) {
			game.returnHit(hit, directionTo(thing.to, thing.from));
			return false;
		}
		return thing.time < thing.flies;
	}
	passBy(game, thing, thrower);
	let isNear = Math.hypot(hero.x - thing.x, hero.y - thing.y) <= radius + BODY;
	if (!thing.struck && isNear) {
		let direction = directionTo(thing.from, thing.to);
		let hit = { power, direction, strong, by, ...(effects === null ? {} : { effects }) };
		let result = game.strikeHero(hit);
		if (result === "parried") {
			hitBack(game, (at) => at === thing, { x: -direction.x, y: -direction.y });
			return true;
		}
		thing.struck = result !== "missed" && result !== "dodged";
	}
	if (thing.isBack) {
		if (thrower === null) return thing.time < thing.flies;
		thing.to = { x: thrower.x, y: thrower.y };
		return (
			thing.time < thing.flies && Math.hypot(thrower.x - thing.x, thrower.y - thing.y) > CATCH.near
		);
	}
	if (thing.time < thing.flies) return true;
	thing.isBack = true;
	send(thing, thrower ?? thing.from, CATCH.speed);
	return thrower !== null;
}

/** Keeps something sent back on its way to whoever threw it, wherever they step to. */
function home(game: Game, thing: Throw): void {
	let thrower = throwerOf(game, thing);
	if (thrower !== null && !mindOf(thrower).hidden) thing.to = { x: thrower.x, y: thrower.y };
}

/** Advances everything foes have thrown in the room. */
export function stepThrows(game: Game, seconds: number): void {
	let { room } = game;
	if (room.throws === undefined || room.throws.length === 0) return;
	room.throws = room.throws.filter((thing) => {
		thing.time += seconds * (thing.turned || thing.isBack ? 1 : foreseenShot(game, thing));
		if (thing.turned) home(game, thing);
		let share = Math.min(1, thing.time / thing.flies);
		thing.x = thing.from.x + (thing.to.x - thing.from.x) * share;
		thing.y = thing.from.y + (thing.to.y - thing.from.y) * share;
		if (thing.comes) return fly(game, thing);
		if (thing.time < thing.flies + (thing.turned ? 0 : thing.fuse)) return true;
		burst(game, thing);
		return false;
	});
	if (game.hero.action.kind === "fallen") room.throws = [];
}
