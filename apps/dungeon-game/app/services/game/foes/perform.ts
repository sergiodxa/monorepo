/**
 * How a foe carries out an attack, from the signal to the pause after it. Every kind of attack goes
 * through the same steps, so all of them can be seen coming, spend stamina and leave an opening.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, FoeAction, FoeSpecies, Vector } from "../types";

import { sweepAllies } from "../allies/hits";
import { quarryOf } from "../allies/state";
import { directionTo, FACINGS, facingOf } from "../combat";
import { TILE } from "../floor";
import { summon } from "../kings/court";
import { isKing } from "../kings/kinds";
import { reignAt } from "../kings/reign";
import { blowOf } from "../last-blow";
import { isLord } from "../lords/kinds";
import { callServants } from "../lords/servants";
import { move as shift } from "../movement";
import { isBlocked } from "../movement";
import { touchDetail } from "../styles/detail";
import { changeAt, wade } from "../world/conditions";

import type { CallMove, Move, RunMove, ShotMove, SweepMove } from "./moves";

import { isBoss } from "./bosses";
import { createFoe } from "./create";
import { emerge } from "./emerge";
import { ASHES, riseAgain } from "./falls";
import { flies } from "./flight";
import { aimSlam, leaveTrail, markDive, markSlam, strike } from "./marks";
import { mindOf } from "./mind";
import {
	bulkOf,
	companyOf,
	hasShield,
	isLost,
	isStronger,
	isSurrounding,
	mouthOf,
	moveOf,
	movesOf,
	powerOf,
} from "./state";
import { strayBlow, strayOf } from "./stray";
import { throwAt } from "./throws";

/** The share of the signal a foe goes on aiming for; after it, the attack goes where it looks. */
const AIMS = 0.6;

/** How close a run has to pass to hit the character, unless it says otherwise. */
const TOUCH = 12;

/** How close a run has to pass to another foe to hit it: no two of them ever stand closer than this. */
const REACHES = 18;

/** The part of a blow when the blade is passing. */
const EDGE = { from: 0.2, to: 0.85 } as const;

/** What an adventurer does besides attacking: a roll, and a drink that treats a wound. */
export const ADVENTURER = {
	roll: { time: 0.27, speed: 200, cost: 20 },
	drink: { time: 1.4 },
} as const;

/** How long a boss takes to change from one phase to the next, when nothing wounds it. */
export const ROAR = { time: 1.2 } as const;

/** Seconds the ones who answer a call take before they attack. */
const ARRIVAL = 0.7;

/** What a foe is told to stand still for. */
const STILL: Vector = { x: 0, y: 0 };

/** Moves a foe and counts its steps for the animation. Answers whether it met something solid. */
export function walk(
	game: Game,
	foe: Foe,
	direction: Vector,
	speed: number,
	seconds: number,
): boolean {
	let far = speed * seconds * (flies(foe.species) ? 1 : wade(game.room, foe));
	let by = { x: direction.x * far, y: direction.y * far };
	foe.walked += Math.hypot(by.x, by.y);
	return shift(game.room, foe, by, { foe: true });
}

/** The side a direction is closest to, one unit long. */
function straighten(direction: Vector): Vector {
	return { ...FACINGS[facingOf(direction)] };
}

/** Whether a foe turns with its aim: one behind a shield only does within its front. */
function canAim(foe: Foe, aim: Vector): boolean {
	return !hasShield(foe) || facingOf(aim) === foe.facing;
}

/** Begins the signal of an attack. */
export function begin(game: Game, foe: Foe, move: Move): void {
	let mind = mindOf(foe);
	let toHero = directionTo(mouthOf(foe), quarryOf(game, foe));
	let aim = canAim(foe, toHero) ? toHero : { ...FACINGS[foe.facing] };
	if (move.kind === "run" && move.straight === true) aim = straighten(aim);
	mind.guarding = false;
	mind.attacks++;
	if (move.cooldown !== undefined) mind.cooldowns.set(move.id, move.cooldown);
	foe.action = { kind: "windup", time: 0, aim, move: move.id };
	if (move.kind === "slam") markSlam(game, foe, move, aim);
}

/** Rests after an attack, or goes on with the one that follows it while there is stamina and room for it. */
function finish(game: Game, foe: Foe, move: Move, length = move.rest): void {
	if (move.next !== undefined) {
		let next = moveOf(game, foe, move.next);
		let quarry = quarryOf(game, foe);
		let distance = Math.hypot(quarry.x - foe.x, quarry.y - foe.y);
		let isFrenzy = next.id === move.id;
		let isFree = isBoss(foe.species) || !isSurrounding(game, foe);
		if (isFree && foe.stamina >= next.cost && (isFrenzy || distance <= next.range.to)) {
			foe.facing = facingOf(directionTo(foe, quarry));
			begin(game, foe, next);
			return;
		}
	}
	let rests = isKing(foe.species) ? reignAt(game.floor).rests : 1;
	foe.action = { kind: "rest", time: 0, length: length * rests };
}

/** Sends the shots of an attack, spread around where it aims. */
function shoot(game: Game, foe: Foe, move: ShotMove, aim: Vector): void {
	let count = move.count ?? 1;
	let stray = strayOf(game, foe);
	let mouth = mouthOf(foe);
	for (let index = 0; index < count; index++) {
		let turn = (index - (count - 1) / 2) * (move.spread ?? 0);
		let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
		let way = turn === 0 ? aim : { x: aim.x * cos - aim.y * sin, y: aim.x * sin + aim.y * cos };
		game.arrows.push({
			x: mouth.x,
			y: mouth.y - 4,
			velocity: { x: way.x * move.speed, y: way.y * move.speed },
			power: powerOf(foe, move),
			returned: false,
			strong: isStronger(foe),
			by: blowOf(game.room, foe),
			...(move.shot === "arrow" ? {} : { look: move.shot }),
			...(stray === null ? {} : { stray }),
			...(move.effects === undefined ? {} : { effects: move.effects }),
		});
	}
	game.emit("shot", foe);
}

/**
 * Follows the character with the aim for the first part of the signal, then attacks where it aimed. One
 * that has lost sight of them attacks where it saw them last.
 */
export function stepWindup(game: Game, foe: Foe, action: FoeAction & { kind: "windup" }): void {
	let move = moveOf(game, foe, action.move);
	if (action.time < move.windup * AIMS && !isLost(foe)) {
		let aim = directionTo(mouthOf(foe), quarryOf(game, foe));
		if (canAim(foe, aim)) {
			action.aim = move.kind === "run" && move.straight === true ? straighten(aim) : aim;
			foe.facing = facingOf(action.aim);
			if (move.kind === "slam") aimSlam(game, foe, move, action.aim);
		}
	}
	if (action.time < move.windup) return;
	foe.stamina -= move.cost;
	let mind = mindOf(foe);
	mind.struck = 0;
	let { aim } = action;
	switch (move.kind) {
		case "run":
			foe.action = { kind: "charge", time: 0, aim, struck: false, move: move.id };
			game.emit("swing", foe);
			return;
		case "shoot": {
			shoot(game, foe, move, aim);
			mind.struck = 1;
			let times = move.times ?? 1;
			if (times === 1) return finish(game, foe, move);
			act(foe, move.id, (move.gap ?? 0) * (times - 1) + 0.01, aim);
			return;
		}
		case "sweep":
			act(foe, move.id, move.time, aim);
			game.emit("swing", foe);
			return;
		case "slam":
			for (let mark of mind.marks) mark.tied = false;
			finish(game, foe, move);
			return;
		case "dive":
			act(foe, move.id, move.time, aim);
			mind.hidden = true;
			markDive(game, foe, move);
			game.emit("hid", foe);
			return;
		case "throw":
			throwAt(game, foe, move);
			finish(game, foe, move);
			return;
		case "poise":
		case "call":
			act(foe, move.id, move.time, aim);
	}
}

/** Starts something a foe does standing, for some seconds. */
export function act(foe: Foe, move: string, length: number, aim: Vector = STILL): void {
	foe.action = { kind: "act", time: 0, length, move, aim };
}

/** Breaks the pillars a run has just met. */
function crumble(game: Game, foe: Foe, aim: Vector): void {
	let { room } = game;
	for (let side of [-6, 0, 6]) {
		let x = foe.x + aim.x * 14 - aim.y * side;
		let y = foe.y - 3 + aim.y * 14 + aim.x * side;
		let [column, row] = [Math.floor(x / TILE), Math.floor(y / TILE)];
		let tiles = room.tiles[row];
		if (tiles?.[column] !== "o") continue;
		room.tiles[row] = `${tiles.slice(0, column)}.${tiles.slice(column + 1)}`;
		game.emit("crumbled", { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE });
	}
}

/**
 * Runs in a straight line, hits once, and rests longer after running into a wall. One that puts all its
 * weight in the run is stunned by the wall instead, once nothing is left of its way forward.
 */
export function stepRun(
	game: Game,
	foe: Foe,
	action: FoeAction & { kind: "charge" },
	seconds: number,
): void {
	let move = moveOf(game, foe, action.move) as RunMove;
	let before = { x: foe.x, y: foe.y };
	let speed = move.speed * (flies(foe.species) ? 1 : (changeAt(game.room, foe).slide ?? 1));
	let met = walk(game, foe, action.aim, speed, seconds);
	if (move.trail !== undefined) leaveTrail(foe, move.trail, move);
	let distance = Math.hypot(game.hero.x - foe.x, game.hero.y - foe.y);
	let touch = Math.max(move.touch ?? TOUCH, bulkOf(foe));
	strayBlow(game, foe, action, {
		covers: (one) => Math.hypot(one.x - foe.x, one.y - foe.y) < Math.max(touch, REACHES),
		way: () => action.aim,
	});
	sweepAllies(
		game,
		(ally) => Math.hypot(ally.x - foe.x, ally.y - foe.y) < touch,
		() => ({ power: powerOf(foe, move), direction: action.aim }),
		foe,
	);
	if (foe.action !== action) return;
	if (!action.struck && distance < touch) {
		action.struck = true;
		let hit = { power: powerOf(foe, move), direction: action.aim, effects: move.effects ?? null };
		strike(game, foe, hit);
		if (foe.action !== action) return;
	}
	if (move.stun !== undefined) {
		let gone = Math.hypot(foe.x - before.x, foe.y - before.y);
		met = met && gone < speed * seconds * 0.5;
	}
	if (!met && action.time < move.time) return;
	if (!met || move.stun === undefined) {
		finish(game, foe, move, met ? move.rest * 1.8 : move.rest);
		return;
	}
	if (move.breaks === true) crumble(game, foe, action.aim);
	game.emit("slam", foe);
	foe.action = { kind: "stagger", time: 0, length: move.stun, push: { ...STILL } };
}

/** Whether a blow around a foe covers somebody: near it and within its arc, or right on top of it. */
function isInArc(
	foe: Foe,
	one: Vector,
	{ aim, arc, reach }: { aim: Vector; arc: number; reach: number },
): boolean {
	let distance = Math.hypot(one.x - foe.x, one.y - foe.y);
	let to = directionTo(foe, one);
	return distance <= reach && (distance < 10 || to.x * aim.x + to.y * aim.y >= Math.cos(arc));
}

/** Hits whoever the blow passes over, the character once, moving forward with it. */
function sweep(
	game: Game,
	foe: Foe,
	{ aim, move, share }: { move: SweepMove; aim: Vector; share: number },
	seconds: number,
): void {
	let { hero } = game;
	let mind = mindOf(foe);
	let { action } = foe;
	let quarry = quarryOf(game, foe);
	let isFar = Math.hypot(quarry.x - foe.x, quarry.y - foe.y) > 18;
	if (move.step !== undefined && isFar) walk(game, foe, aim, move.step, seconds);
	if (share < EDGE.from || share > EDGE.to) return;
	let isCovered = (one: Vector) => isInArc(foe, one, { aim, arc: move.arc, reach: move.reach });
	let power = powerOf(foe, move);
	touchDetail(game, { covers: isCovered, damage: undefined, isFoe: true });
	strayBlow(game, foe, action, { covers: isCovered, way: (one) => directionTo(foe, one) });
	sweepAllies(game, isCovered, (ally) => ({ power, direction: directionTo(foe, ally) }), foe);
	if (mind.struck > 0 || foe.action !== action || !isCovered(hero)) return;
	let hit = { power, direction: directionTo(foe, hero), effects: move.effects ?? null };
	if (strike(game, foe, hit)) mind.struck = 1;
}

/** Free places around a foe for the ones it calls, away from the character. */
export function placesAround(game: Game, foe: Foe): Vector[] {
	let { hero } = game;
	let places = [24, 36].flatMap((distance) =>
		Array.from({ length: 8 }, (_, index) => {
			let angle = (index * 3 * Math.PI) / 4;
			return { x: foe.x + Math.cos(angle) * distance, y: foe.y + Math.sin(angle) * distance };
		}),
	);
	return places.filter(
		(place) => !isBlocked(game, place) && Math.hypot(place.x - hero.x, place.y - hero.y) > 34,
	);
}

/** Has a foe begin an attack it was ordered to, unless it lacks it or is in the middle of something. */
function obey(game: Game, foe: Foe, ordered: string): void {
	let own = movesOf(game, foe).find(({ id }) => id === ordered);
	if (own === undefined || !["hunt", "rest"].includes(foe.action.kind)) return;
	begin(game, foe, own);
}

/** Brings others, awake and about to attack, and strengthens or mends the ones already there. */
function call(game: Game, foe: Foe, move: CallMove): void {
	let mind = mindOf(foe);
	game.emit("called", foe);
	for (let other of companyOf(game, foe)) {
		if (move.rouses !== undefined) mindOf(other).roused = move.rouses;
		if (move.orders !== undefined) obey(game, other, move.orders);
		if (move.mends === undefined) continue;
		if (other.shield !== null) other.shield = Math.min(1, other.shield + move.mends);
		other.armor.condition = Math.min(1, other.armor.condition + move.mends);
	}
	if (isKing(foe.species) && move.brings !== undefined) return summon(game, foe, move);
	if (move.brings === undefined || mind.calls >= (move.most ?? 1)) return;
	mind.calls++;
	let vacancies = Math.max(0, (move.crowd ?? Infinity) - game.room.foes.length);
	let coming = move.brings.slice(0, vacancies);
	if (isLord(foe.species)) return callServants(game, foe, coming);
	let places = placesAround(game, foe);
	bring(
		game,
		coming.map((species, index) => ({ at: places[index] ?? foe, species })),
	);
}

/** Puts others in the room, awake and about to attack, who call nobody themselves. */
export function bring(
	game: Game,
	others: ReadonlyArray<{ species: FoeSpecies; at: Vector }>,
): void {
	let { room } = game;
	let id = Math.max(0, ...room.foes.map((other) => other.id));
	for (let [index, { at, species }] of others.entries()) {
		let called = createFoe(id + index + 1, species, at, { floor: Math.max(1, game.floor) });
		let calledMind = mindOf(called);
		calledMind.hidden = false;
		calledMind.calls = Infinity;
		called.facing = facingOf(directionTo(called, game.hero));
		called.action = { kind: "rest", time: 0, length: ARRIVAL + index * 0.3 };
		room.foes.push(called);
	}
}

/** Advances what a foe does standing: a blow, a burst of shots, a dive, a call, a roll, a drink or a body getting up. */
export function stepAct(
	game: Game,
	foe: Foe,
	action: FoeAction & { kind: "act" },
	seconds: number,
): void {
	let mind = mindOf(foe);
	let isOver = action.time >= action.length;
	if (action.move === ASHES) {
		if (isOver) riseAgain(game, foe);
		return;
	}
	if (action.move === "rise") {
		if (isOver) foe.action = { kind: "hunt", time: 0 };
		return;
	}
	if (action.move === "roll") {
		walk(game, foe, action.aim, ADVENTURER.roll.speed, seconds);
		if (isOver) foe.action = { kind: "hunt", time: 0 };
		return;
	}
	if (action.move === "drink") {
		if (!isOver) return;
		mind.potions--;
		foe.life++;
		mind.life = foe.life;
		game.emit("drank", foe);
		foe.action = { kind: "hunt", time: 0 };
		return;
	}
	let move = moveOf(game, foe, action.move);
	switch (move.kind) {
		case "sweep":
			sweep(game, foe, { move, aim: action.aim, share: action.time / action.length }, seconds);
			break;
		case "shoot": {
			let fired = Math.min(move.times ?? 1, 1 + Math.floor(action.time / (move.gap ?? 1)));
			if (fired > mind.struck) {
				shoot(game, foe, move, action.aim);
				mind.struck = fired;
			}
			break;
		}
		case "call":
			if (isOver) call(game, foe, move);
			break;
		case "dive":
			if (isOver) emerge(game, foe, move.mark);
			break;
		case "poise":
		case "throw":
			break;
	}
	if (isOver && foe.action === action) finish(game, foe, move);
}
