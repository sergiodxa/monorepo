/**
 * A scripted player that fights with any weapon the way it is meant to be used: closes in, strikes in
 * the openings, rolls aside once from each signal, and keeps its distance with a bow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../services/game/engine";
import type { Arrow, Controls, Foe, Gear, Vector } from "../services/game/types";

import { FIXED_STEP } from "../services/game/balance";
import { directionTo } from "../services/game/combat";
import { NO_CONTROLS } from "../services/game/engine";
import { signalOf } from "../services/game/foes/state";
import { heldIn } from "../services/game/weapons/hands";
import { MOVES } from "../services/game/weapons/moves";

import { arena, CENTER } from "./arena";

/** Which buttons a fighter strikes with: one hand's, or both in turns. */
export type Style = "main" | "off" | "both";

/** How a fight ended. */
export interface Fight {
	won: boolean;
	seconds: number;
	wounds: number;
}

/** The direction to one side of another. */
function aside({ x, y }: Vector): Vector {
	return { x: -y, y: x };
}

/** Whether a foe is about to hit the character, late enough in its signal to roll past it. */
function threatens(foe: Foe, distance: number): boolean {
	if (foe.species === "archer" || distance > 90) return false;
	if (foe.action.kind === "charge") return !foe.action.struck;
	return (signalOf(foe) ?? 0) > 0.7;
}

/** What the fighter holds in this step. */
function decide(game: Game, style: Style, time: number, answered: Set<object>): Partial<Controls> {
	let { hero, room } = game;
	let distanceTo = (at: Vector) => Math.hypot(at.x - hero.x, at.y - hero.y);
	let threat = room.foes.find(
		(foe) => threatens(foe, distanceTo(foe)) && !answered.has(foe.action),
	);
	let arrow = game.arrows.find(
		(one: Arrow) => one.shot === undefined && distanceTo(one) < 28 && !answered.has(one),
	);
	if (threat !== undefined || arrow !== undefined) {
		let way = threat ? directionTo(threat, hero) : directionTo({ x: 0, y: 0 }, arrow!.velocity);
		let isReady = hero.action.kind === "free" || hero.action.kind === "charge";
		if (isReady) answered.add(threat ? threat.action : arrow!);
		return { move: aside(way), dodge: isReady };
	}
	let [target] = [...room.foes].sort((a, b) => distanceTo(a) - distanceTo(b));
	if (target === undefined) return {};
	let way = directionTo(hero, target);
	let distance = distanceTo(target);
	let beat = Math.floor(time * 12);
	let isDown = beat % 2 === 0;
	let isOff = style === "off" || (style === "both" && Math.floor(beat / 2) % 2 === 1);
	let button = isOff ? "block" : "attack";
	let held = heldIn(game.progress.gear, isOff ? "off" : "main") ?? { weapon: "fists" as const };
	if (held.weapon === "bow") {
		let isDrawing = hero.action.kind === "charge";
		let move = distance < 50 && !isDrawing ? { x: -way.x, y: -way.y } : { x: 0, y: 0 };
		let pulls = isDrawing && hero.action.kind === "charge" ? hero.action.time < 0.5 : isDown;
		return { move, aim: way, [button]: pulls };
	}
	let isSignal = target.action.kind === "windup" && target.species !== "archer";
	let reach = MOVES[held.weapon].chain[0]!.reach + 2;
	let strikes = distance < reach && isDown && !isSignal && hero.stamina > 12;
	let move = distance < 14 || isSignal ? { x: way.x * 0.01, y: way.y * 0.01 } : way;
	return { move, run: distance > 45 && hero.stamina > 45, [button]: strikes };
}

/** Plays a whole fight against foes that already know the character is there. */
export function fight(gear: Partial<Gear>, foes: Foe[], style: Style, seed: number): Fight {
	let game = arena(gear, foes, seed);
	let spread = { x: ((seed * 37) % 60) - 30, y: ((seed * 13) % 30) - 15 };
	Object.assign(game.hero, { x: CENTER.x + spread.x, y: CENTER.y + spread.y });
	game.alert();
	let answered = new Set<object>();
	let seconds = 0;
	let isOver = () => game.room.foes.length === 0 || game.hero.action.kind === "fallen";
	for (; seconds < 60 && !isOver(); seconds += FIXED_STEP) {
		game.step({ ...NO_CONTROLS, ...decide(game, style, seconds, answered) });
	}
	return { won: game.room.foes.length === 0, seconds, wounds: game.hero.wounds };
}

/** The middle of some numbers. */
export function median(values: ReadonlyArray<number>): number {
	return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? Infinity;
}
