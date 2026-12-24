/**
 * What is about to hit the character, read only from what the page shows: the signals of the foes, the
 * marks on the floor and the arrows in the air. A scripted player decides from it when to get away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../services/game/engine";
import type { Arrow, Foe, Vector } from "../services/game/types";

import { directionTo, FACINGS } from "../services/game/combat";
import { sizeOf, TILE } from "../services/game/floor";
import { mindOf } from "../services/game/foes/mind";
import { isAwake, moveOf } from "../services/game/foes/state";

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
}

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
	if (Math.hypot(x, y) > move.reach + (move.step ?? 0) * move.time + 4) return [];
	if (action.kind === "act" && mindOf(foe).struck > 0) return [];
	let left = signal + (action.kind === "windup" ? move.time * 0.2 : 0);
	return [{ source, left, way: directionTo(foe, hero), from }];
}

/** Everything on its way to the character, the closest in time first. */
export function dangersOf(game: Game): Danger[] {
	let foes = game.room.foes.filter(isAwake);
	return [
		...foes.flatMap((foe) => [...attackOf(game, foe), ...marksOf(game, foe)]),
		...game.arrows.flatMap((arrow) => arrowOf(game, arrow)),
	].sort((a, b) => a.left - b.left);
}
