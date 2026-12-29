/**
 * How each role moves between attacks, and when it is ready for the next one: rushers go straight or
 * circle, shooters keep a distance, swarms flutter, callers stay behind the others, and adventurers
 * measure the character from behind a shield.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { quarryOf } from "../allies/state";
import { directionTo, FACINGS } from "../combat";
import { isClear, isInSight } from "../floor";
import { canSummon, holdCourt } from "../kings/court";
import { isKing } from "../kings/kinds";
import { canRun, wayTo } from "../movement";

import type { Move } from "./moves";
import type { Manner } from "./species";

import { isBoss } from "./bosses";
import { mindOf } from "./mind";
import { act, ADVENTURER, begin, walk } from "./perform";
import {
	companyOf,
	fullLifeOf,
	hasShield,
	isCrowded,
	isThreatened,
	mannerOf,
	movesOf,
	speedOf,
	statsOf,
} from "./state";
import { isEmptyHanded } from "./throws";

/** How close a foe walks up to the character. */
const NEAR = 26;

/** How far from the character a pack circles, and a boss does. */
const ORBIT = { pack: 60, boss: 88 } as const;

/** Seconds a foe that circles waits for the character's back before it attacks anyway. */
const IMPATIENCE = 1.5;

/** How long one that is alone runs away before it calls the others. */
const FLIGHT = 1.4;

/** How a foe walks without seeing: a share of its speed, turning by some radians every so many seconds. */
const GROPING = { speed: 0.35, turns: 0.6, each: 2.3 } as const;

/** How far off its row or column a foe that only runs along them can be. */
const ALIGNED = 9;

/**
 * What an adventurer decides by: the seconds between two rolls, more for the one who went before since the
 * fight is long, how long a shield stays up, and when to drink.
 */
const DUEL = { near: 32, roll: 2.2, master: 4, shield: 0.45, drink: 74, sips: 5 } as const;

/** What a foe sees of whoever it goes for in a step: the character, or one of their allies. */
interface Look {
	distance: number;
	toHero: Vector;
	/** Seconds since it last attacked. */
	time: number;
	seconds: number;
}

/** Whether a call makes sense now: to somebody, by one that is alone, or with room for more. */
function canCall(game: Game, foe: Foe, move: Move & { kind: "call" }): boolean {
	let company = companyOf(game, foe).length;
	if (isKing(foe.species)) return move.brings === undefined ? company > 0 : canSummon(game);
	let mind = mindOf(foe);
	if (move.when === "together" && company === 0) return false;
	if (move.when === "alone" && (company > 0 || mind.fleeing < FLIGHT)) return false;
	let brings = move.brings !== undefined && mind.calls < (move.most ?? 1);
	if (brings && game.room.foes.length >= (move.crowd ?? Infinity)) brings = false;
	return brings || (company > 0 && (move.rouses ?? move.mends) !== undefined);
}

/** Whether a run needs room for the whole body on its way: any but a boss's and those a wall is meant to stop. */
function needsRoom(foe: Foe, move: Move): boolean {
	return move.kind === "run" && move.stun === undefined && !isBoss(foe.species);
}

/** Whether a foe that runs at its prey would meet the corner of something on the way. */
function isCornered(game: Game, foe: Foe): boolean {
	if (!movesOf(game, foe).some((move) => needsRoom(foe, move))) return false;
	return !canRun(game.room, foe, quarryOf(game, foe));
}

/** Whether nothing stops an attack: the ones that move the foe need floor all the way, and the rest only sight. */
function canReach(game: Game, foe: Foe, move: Move): boolean {
	let { blind, kind } = move;
	if (blind === true) return true;
	let { room } = game;
	let quarry = quarryOf(game, foe);
	if (needsRoom(foe, move) && !canRun(room, foe, quarry)) return false;
	let isMoving = kind === "run" || kind === "sweep";
	return isMoving ? isClear(room, foe, quarry) : isInSight(room, foe, quarry);
}

/** Whether a foe can begin an attack from where it stands. */
function canUse(game: Game, foe: Foe, move: Move, { distance }: Look): boolean {
	let mind = mindOf(foe);
	if (move.follow === true || foe.stamina < move.cost) return false;
	if (move.hands !== undefined) {
		if (isEmptyHanded(game.room, foe) !== (move.hands === "empty")) return false;
	}
	if (distance > move.range.to || distance < move.range.from) return false;
	if ((mind.cooldowns.get(move.id) ?? 0) > 0) return false;
	if (!canReach(game, foe, move)) return false;
	if (move.kind === "call") return canCall(game, foe, move);
	if (isBoss(foe.species)) return true;
	if (move.kind === "run" && move.straight === true) {
		let { x, y } = quarryOf(game, foe);
		if (Math.min(Math.abs(x - foe.x), Math.abs(y - foe.y)) > ALIGNED) return false;
	}
	return !isCrowded(game, foe);
}

/** The next attack of a foe: a call when there is one to make, and otherwise each in its turn. */
export function chooseMove(game: Game, foe: Foe, look: Look): Move | null {
	let ready = movesOf(game, foe).filter((move) => canUse(game, foe, move, look));
	let call = ready.find((move) => move.kind === "call");
	return call ?? ready[mindOf(foe).attacks % ready.length] ?? null;
}

/** Whether a foe has waited enough to attack; one that circles waits for the character's back. */
export function isReady(game: Game, foe: Foe, { time, toHero }: Look): boolean {
	let { patience } = statsOf(foe.species);
	let wait = patience.base + (foe.id % 3) * patience.each;
	if (time <= wait) return false;
	if (mannerOf(foe) !== "circle" || isBoss(foe.species)) return true;
	let front = FACINGS[quarryOf(game, foe).facing];
	let isBehind = -(toHero.x * front.x + toHero.y * front.y) < 0.2;
	return isBehind || time > wait + IMPATIENCE;
}

/** Walks up to the character, around whatever is between them. */
function approach(game: Game, foe: Foe, { distance, seconds }: Look): void {
	let isThere = distance <= NEAR && isClear(game.room, foe, quarryOf(game, foe));
	if (isThere && !isCornered(game, foe)) return;
	walk(game, foe, wayTo(game.room, foe, quarryOf(game, foe)), speedOf(foe), seconds);
}

/** Flies toward the character, swinging from side to side at its own pace. */
function flutter(game: Game, foe: Foe, { distance, seconds, time }: Look): void {
	let isThere = distance <= NEAR && isClear(game.room, foe, quarryOf(game, foe));
	if (isThere && !isCornered(game, foe)) return;
	let way = wayTo(game.room, foe, quarryOf(game, foe));
	let turn = Math.sin(time * 4 + foe.id * 2.1) * 1.2;
	let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
	let swung = { x: way.x * cos - way.y * sin, y: way.x * sin + way.y * cos };
	walk(game, foe, swung, speedOf(foe), seconds);
}

/** Stays between two distances with a clear line, sliding along the wall when it runs out of room. */
function keepDistance(game: Game, foe: Foe, { distance, seconds, toHero }: Look): void {
	let speed = speedOf(foe);
	let { near, far } = statsOf(foe.species).keeps ?? { near: 70, far: 116 };
	if (!isInSight(game.room, foe, quarryOf(game, foe))) {
		walk(game, foe, wayTo(game.room, foe, quarryOf(game, foe)), speed, seconds);
	} else if (distance < near) {
		if (walk(game, foe, { x: -toHero.x, y: -toHero.y }, speed, seconds)) {
			walk(game, foe, { x: -toHero.y, y: toHero.x }, speed, seconds);
		}
	} else if (distance > far) {
		walk(game, foe, toHero, speed, seconds);
	}
}

/** Goes around the character at a distance, and turns back where a wall ends the circle. */
function circle(game: Game, foe: Foe, look: Look): void {
	let { distance, seconds, toHero } = look;
	let isCut = !isClear(game.room, foe, quarryOf(game, foe)) || isCornered(game, foe);
	if (isCut) return approach(game, foe, look);
	let mind = mindOf(foe);
	let orbit = isBoss(foe.species) ? ORBIT.boss : ORBIT.pack;
	let pull = Math.max(-1, Math.min(1, (distance - orbit) / 18));
	let way = foe.id % 2 === 0 ? mind.way : -mind.way;
	let x = toHero.x * pull - toHero.y * way;
	let y = toHero.y * pull + toHero.x * way;
	let length = Math.hypot(x, y);
	let speed = speedOf(foe) * 0.85;
	if (walk(game, foe, { x: x / length, y: y / length }, speed, seconds)) mind.way = -mind.way;
}

/** Walks sideways until it is on the character's row, and waits there for its run. */
function sidle(game: Game, foe: Foe, look: Look): void {
	let quarry = quarryOf(game, foe);
	let across = quarry.y - foe.y;
	if (!isClear(game.room, foe, quarry)) return approach(game, foe, look);
	if (Math.abs(across) > 3) {
		let met = walk(game, foe, { x: 0, y: Math.sign(across) }, speedOf(foe), look.seconds);
		if (met) approach(game, foe, look);
	} else if (look.distance < 30) {
		walk(game, foe, { x: -Math.sign(look.toHero.x), y: 0 }, speedOf(foe), look.seconds);
	}
}

/**
 * Stays behind the others while some of them fight; alone, it runs away while it can still call some.
 * It fights in any other case, so two of a kind never wait for each other.
 */
function hangBack(game: Game, foe: Foe, look: Look): void {
	let mind = mindOf(foe);
	let { distance, seconds, toHero } = look;
	let company = companyOf(game, foe);
	let isCovered = company.some((other) => mannerOf(other) !== "timid");
	let canReturn = movesOf(game, foe).some(
		(move) => move.kind === "call" && move.when === "alone" && mind.calls < (move.most ?? 1),
	);
	if (isCovered) {
		if (distance > 96) approach(game, foe, look);
		else if (distance < 64) flee(game, foe, toHero, seconds);
		return;
	}
	if (!canReturn || company.length > 0) return approach(game, foe, look);
	mind.fleeing += seconds;
	flee(game, foe, toHero, seconds);
}

/** Runs away from the character, along the wall once it reaches one. */
export function flee(game: Game, foe: Foe, toHero: Vector, seconds: number): void {
	let mind = mindOf(foe);
	let speed = speedOf(foe) * 1.15;
	if (!walk(game, foe, { x: -toHero.x, y: -toHero.y }, speed, seconds)) return;
	if (walk(game, foe, { x: -toHero.y * mind.way, y: toHero.x * mind.way }, speed, seconds)) {
		mind.way = -mind.way;
	}
}

/**
 * Fights as the character does: covers itself or rolls when it is about to be hit, drinks from afar,
 * and otherwise walks up to the distance its weapon needs, around the character.
 */
function duel(game: Game, foe: Foe, look: Look): void {
	let mind = mindOf(foe);
	let { distance, seconds, toHero } = look;
	mind.held = Math.max(0, mind.held - seconds);
	let isShooter = movesOf(game, foe)[0]!.kind === "shoot";
	if (isThreatened(game, foe)) {
		if (hasShield(foe) && foe.stamina > 30) mind.held = DUEL.shield;
		else if (foe.stamina > ADVENTURER.roll.cost && (mind.cooldowns.get("roll") ?? 0) <= 0) {
			mind.cooldowns.set("roll", isBoss(foe.species) ? DUEL.master : DUEL.roll);
			foe.stamina -= ADVENTURER.roll.cost;
			let side = foe.id % 2 === mind.attacks % 2 ? 1 : -1;
			let aim = isShooter
				? { x: -toHero.x, y: -toHero.y }
				: { x: -toHero.y * side, y: toHero.x * side };
			act(foe, "roll", ADVENTURER.roll.time, aim);
			game.emit("dodge", foe);
			return;
		}
	}
	mind.guarding = mind.held > 0;
	let isHurt = foe.life <= fullLifeOf(foe) - 1;
	if (isHurt && mind.potions > 0 && distance > DUEL.drink) {
		act(foe, "drink", ADVENTURER.drink.time);
		return;
	}
	if (isHurt && mind.potions > 0 && mind.fleeing < DUEL.sips) {
		mind.fleeing += seconds;
		flee(game, foe, toHero, seconds);
		return;
	}
	if (isShooter) return keepDistance(game, foe, look);
	if (distance > DUEL.near || !isClear(game.room, foe, quarryOf(game, foe)))
		approach(game, foe, look);
	else {
		let speed = speedOf(foe) * 0.45;
		walk(game, foe, { x: -toHero.y * mind.way, y: toHero.x * mind.way }, speed, seconds);
	}
}

/** Stays where it is. */
function stay(): void {}

/** What each manner does in a step. */
const MANNERS: Readonly<Record<Manner, (game: Game, foe: Foe, look: Look) => void>> = {
	approach,
	flutter,
	distance: keepDistance,
	circle,
	sidle,
	timid: hangBack,
	court: holdCourt,
	duel,
	still: stay,
};

/** Begins an attack when it can, and otherwise moves the way its species does. */
export function hunt(game: Game, foe: Foe, look: Look, looks: boolean): void {
	if (looks && isReady(game, foe, look)) {
		let move = chooseMove(game, foe, look);
		if (move !== null) {
			begin(game, foe, move);
			return;
		}
	}
	MANNERS[mannerOf(foe)](game, foe, look);
}

/** Feels its way around without seeing the character, a few steps to each side, and never attacks. */
export function grope(
	game: Game,
	foe: Foe,
	{ seconds, time }: Pick<Look, "seconds" | "time">,
): void {
	let angle = foe.id * GROPING.each + Math.floor(time / GROPING.turns) * GROPING.each;
	let way = { x: Math.cos(angle), y: Math.sin(angle) };
	walk(game, foe, way, speedOf(foe) * GROPING.speed, seconds);
}

/** Goes on backing away while it recovers, for a shooter that never stands still. */
export function backAway(game: Game, foe: Foe, seconds: number): void {
	let quarry = quarryOf(game, foe);
	let distance = Math.hypot(quarry.x - foe.x, quarry.y - foe.y);
	if (distance > (statsOf(foe.species).keeps?.near ?? 0)) return;
	keepDistance(game, foe, { distance, toHero: directionTo(foe, quarry), time: 0, seconds });
}
