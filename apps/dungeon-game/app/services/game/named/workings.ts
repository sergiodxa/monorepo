/**
 * What a power leaves in the room for a while: a puddle, a crack that opens ahead, a wave that runs along the
 * floor. Each one hurts or holds the foes it touches by its own numbers, and goes away with the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { Game } from "../engine";
import type { Foe, Room, Vector } from "../types";
import type { HitEffects } from "../weapons/effects";

import { directionTo } from "../combat";
import { isWall } from "../floor";
import { mindOf } from "../foes/mind";
import { isBeaten, isUnseen } from "../foes/state";
import { isGreat } from "../foes/stray";
import { isSteady, steadyAfter } from "../foes/traits";
import { hurt } from "../strikes";
import { leave, stun } from "../weapons/effects";

/** What each one looks like. */
export type WorkingKind =
	| "puddle"
	| "crack"
	| "wave"
	| "splash"
	| "sprouts"
	| "breath"
	| "bolt"
	| "blaze"
	| "miasma"
	| "flash"
	| "gust"
	| "stones"
	| "sparks"
	| "gale"
	| "feathers"
	| "scream"
	| "bash";

/** The numbers of what a power leaves. */
export interface Leaves {
	kind: WorkingKind;
	/** Seconds it lasts, and those before it starts to work. */
	lasts: number;
	waits?: number;
	/** How far it reaches to each side of its middle, in pixels. */
	radius: number;
	/** How long it is, for one that opens in a line. */
	length?: number;
	/** The pixels it runs each second, for one that moves. */
	speed?: number;
	/** The share of the blow that made it each of its hits has; nothing for one that only holds. */
	share?: number;
	/** Seconds between two hits on the same foe; one without it hits each foe once. */
	every?: number;
	damage?: DamageType;
	effects?: HitEffects;
	/** Seconds it leaves a foe open. */
	stun?: number;
	/** Seconds it holds the feet of a foe. */
	binds?: number;
	/** Whether it begins at the character and goes where they look. */
	isAhead?: boolean;
}

/** One of them in a room. */
export interface Working extends Vector {
	leaves: Leaves;
	/** The way it opens or runs. */
	way: Vector;
	power: number;
	time: number;
	/** When each foe can be hit again, by its id. */
	next: Map<number, number>;
	room: Room;
}

/** Leaves something in the room, from a place and toward a way, with the power of the blow that made it. */
export function leaveWorking(
	game: Game,
	leaves: Leaves,
	{ at, power, way }: { at: Vector; power: number; way: Vector },
): void {
	let long = Math.hypot(way.x, way.y);
	game.workings.push({
		leaves,
		x: at.x,
		y: at.y,
		way: long === 0 ? { x: 0, y: 1 } : { x: way.x / long, y: way.y / long },
		power,
		time: 0,
		next: new Map(),
		room: game.room,
	});
}

/** How far a point is from the middle of one, or from its line. */
export function distanceTo({ leaves, way, x, y }: Working, at: Vector): number {
	let along = (at.x - x) * way.x + (at.y - y) * way.y;
	let share = Math.min(leaves.length ?? 0, Math.max(0, along));
	return Math.hypot(at.x - x - way.x * share, at.y - y - way.y * share);
}

/** Holds a common foe where it stands for some seconds, from where it can still strike whoever is near. */
export function bind(game: Game, foe: Foe, seconds: number): void {
	if (isBeaten(foe) || isGreat(foe)) return;
	let mind = mindOf(foe);
	if (mind.bound <= 0) game.emit("bound", foe);
	mind.bound = Math.max(mind.bound, seconds);
}

/** Does to a foe what the place it stands on does. */
function touch(game: Game, working: Working, foe: Foe): void {
	let { leaves, power, time } = working;
	let { damage, effects = {}, every = Infinity, share = 0, stun: seconds = 0 } = leaves;
	if (time < (working.next.get(foe.id) ?? 0)) return;
	working.next.set(foe.id, time + every);
	if (leaves.binds !== undefined) bind(game, foe, leaves.binds);
	let held = isSteady(foe) || isGreat(foe) ? 0 : seconds;
	if (share > 0) {
		let direction = leaves.speed === undefined ? directionTo(working, foe) : working.way;
		let hit = { power: power * share, direction, effects };
		hurt(game, foe, damage === undefined ? hit : { ...hit, damage }, held);
	} else {
		leave(foe, effects);
		if (held > 0) stun(foe, held);
	}
	if (held > 0) steadyAfter(foe, held);
}

/** Advances one, and answers whether it goes on. */
function step(game: Game, working: Working, seconds: number): boolean {
	let { lasts, radius, speed = 0, waits = 0 } = working.leaves;
	working.time += seconds;
	if (working.time < waits) return true;
	if (speed > 0) {
		working.x += working.way.x * speed * seconds;
		working.y += working.way.y * speed * seconds;
		if (isWall(game.room, working.x, working.y)) return false;
	}
	for (let foe of game.room.foes.slice()) {
		if (isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) continue;
		if (distanceTo(working, foe) <= radius) touch(game, working, foe);
	}
	return working.time < waits + lasts;
}

/** Advances what the powers left in the room; what was left in another one is gone. */
export function stepWorkings(game: Game, seconds: number): void {
	if (game.workings.length === 0) return;
	let here = game.workings.filter(({ room }) => room === game.room);
	game.workings = [];
	let kept = here.filter((working) => step(game, working, seconds));
	game.workings = [...kept, ...game.workings];
}
