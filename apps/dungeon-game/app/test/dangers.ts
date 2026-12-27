/**
 * What is about to hit the character, read only from what the page shows: the signals of the foes, the
 * marks on the floor and the arrows in the air. A scripted player decides from it when to get away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../services/game/engine";
import type { SweepMove } from "../services/game/foes/moves";
import type { Throw } from "../services/game/foes/throws";
import type { Arrow, Foe, Vector } from "../services/game/types";

import { FIXED_STEP } from "../services/game/balance";
import { directionTo, FACINGS } from "../services/game/combat";
import { sizeOf, TILE } from "../services/game/floor";
import { mindOf } from "../services/game/foes/mind";
import { isAwake, moveOf } from "../services/game/foes/state";

import { hazardsOf } from "./hazards";

/** Something on its way to the character. */
export interface Danger {
	/** What it comes from, which stays the same until it lands, so a player answers it once. */
	source: object | string;
	/** Seconds left. */
	left: number;
	/** The way out. */
	way: Vector;
	/** Where a shield has to face, or null for what no shield stops. */
	from: Vector | null;
	/** Whether the floor warns of it with time to walk away, which anybody does as soon as they notice. */
	isPlain?: boolean;
}

/** The narrowest arc somebody backs away from; a thinner blow is left to one side. */
const THIN = 0.3;

/** A direction at right angles to another, toward the middle of the room. */
function aside({ hero, room }: Game, direction: Vector): Vector {
	let { columns, rows } = sizeOf(room);
	let way = { x: -direction.y, y: direction.x };
	let middle = { x: (columns * TILE) / 2 - hero.x, y: (rows * TILE) / 2 + 20 - hero.y };
	return way.x * middle.x + way.y * middle.y >= 0 ? way : { x: -way.x, y: -way.y };
}

/** The marks a foe has put on the floor under the character. */
function marksOf(game: Game, foe: Foe): Danger[] {
	let { hero } = game;
	return mindOf(foe).marks.flatMap((mark) => {
		let distance = Math.hypot(mark.x - hero.x, mark.y - hero.y);
		if (mark.isRing === true || mark.isWay === true) return [];
		if (mark.time < 0 || distance > mark.radius + 6) return [];
		if (mark.follows && mark.time < mark.lands * 0.55) return [];
		let way = distance < 3 ? aside(game, FACINGS[hero.facing]) : directionTo(mark, hero);
		return [{ source: mark, left: Math.max(0, mark.lands - mark.time), way, from: null }];
	});
}

/** An arrow that will pass close enough to hit, or nothing. */
function arrowOf({ hero }: Game, arrow: Arrow): Danger[] {
	if (arrow.returned || arrow.shot !== undefined) return [];
	let speed = Math.hypot(arrow.velocity.x, arrow.velocity.y);
	let way = { x: arrow.velocity.x / speed, y: arrow.velocity.y / speed };
	let [x, y] = [hero.x - arrow.x, hero.y - 4 - arrow.y];
	let along = x * way.x + y * way.y;
	let off = x * -way.y + y * way.x;
	if (along < -4 || Math.abs(off) > 13) return [];
	let side = off >= 0 ? 1 : -1;
	let left = Math.max(0, along - 9) / speed;
	return [
		{
			source: arrow,
			left,
			way: { x: -way.y * side, y: way.x * side },
			from: { x: -way.x, y: -way.y },
		},
	];
}

/** The weapon of a foe that flies by and comes back, while it can still hit on this way. */
function thrownAt({ hero }: Game, thing: Throw): Danger[] {
	let { comes, flies, from, radius, struck, time, to, turned } = thing;
	if (!comes || struck || turned) return [];
	let way = directionTo(from, to);
	let [x, y] = [hero.x - thing.x, hero.y - thing.y];
	let along = x * way.x + y * way.y;
	let off = x * -way.y + y * way.x;
	let far = Math.hypot(to.x - thing.x, to.y - thing.y);
	if (along < -4 || Math.abs(off) > radius + 10 || along > far + radius) return [];
	let speed = Math.max(1, far / Math.max(FIXED_STEP, flies - time));
	let side = off >= 0 ? 1 : -1;
	return [
		{
			source: from,
			left: Math.max(0, along - radius) / speed,
			way: { x: -way.y * side, y: way.x * side },
			from: { x: -way.x, y: -way.y },
		},
	];
}

/** The ring of a scream, which hurts as it passes and nowhere else. */
function ringAt(game: Game, foe: Foe, { left, move }: { left: number; move: SweepMove }): Danger[] {
	let { action } = foe;
	let distance = Math.hypot(game.hero.x - foe.x, game.hero.y - foe.y);
	let gone = action.kind === "act" ? action.time : 0;
	let passes = (distance / move.reach) * move.time - gone;
	if (distance > move.reach + 9 || passes < 0) return [];
	let source = `${foe.id}/${mindOf(foe).attacks}`;
	return [{ source, left: left + passes, way: directionTo(foe, game.hero), from: null }];
}

/** The attack of a foe that will reach the character, or nothing. */
function attackOf(game: Game, foe: Foe): Danger[] {
	let { hero } = game;
	let { action } = foe;
	if (action.kind !== "windup" && action.kind !== "charge" && action.kind !== "act") return [];
	let move = moveOf(game, foe, action.move);
	let [x, y] = [hero.x - foe.x, hero.y - foe.y];
	let signal = action.kind === "windup" ? move.windup - action.time : 0;
	let source = `${foe.id}/${mindOf(foe).attacks}`;
	let from = directionTo(hero, foe);
	if (move.kind === "run" && action.kind !== "act") {
		let along = x * action.aim.x + y * action.aim.y;
		let off = Math.abs(x * -action.aim.y + y * action.aim.x);
		let touch = (move.touch ?? 12) + 4;
		if (action.kind === "charge" && action.struck) return [];
		if (along < -touch || off > touch || along > move.time * move.speed + touch) return [];
		let left = signal + Math.max(0, along - touch) / move.speed;
		return [{ source, left, way: aside(game, action.aim), from }];
	}
	if (move.kind !== "sweep") return [];
	if (move.id === "banshee-scream") return ringAt(game, foe, { left: signal, move });
	if (Math.hypot(x, y) > move.reach + (move.step ?? 0) * move.time + 4) return [];
	if (action.kind === "act" && mindOf(foe).struck > 0) return [];
	let left = signal + (action.kind === "windup" ? move.time * 0.2 : 0);
	let way = move.arc < THIN ? aside(game, action.aim) : directionTo(foe, hero);
	return [{ source, left, way, from }];
}

/** What the floor under the character is about to do. */
function groundOf(game: Game): Danger[] {
	let { hero } = game;
	return hazardsOf(game).flatMap(({ left, source, wayOut }) => {
		let seconds = left(hero);
		if (seconds === Infinity) return [];
		return [{ source, left: seconds, way: wayOut(hero), from: null, isPlain: true }];
	});
}

/** Everything on its way to the character, the closest in time first. */
export function dangersOf(game: Game): Danger[] {
	let foes = game.room.foes.filter(isAwake);
	return [
		...foes.flatMap((foe) => [...attackOf(game, foe), ...marksOf(game, foe)]),
		...game.arrows.flatMap((arrow) => arrowOf(game, arrow)),
		...(game.room.throws ?? []).flatMap((thing) => thrownAt(game, thing)),
		...groundOf(game),
	].sort((a, b) => a.left - b.left);
}
