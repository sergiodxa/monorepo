/**
 * How foes fight. Skeletons signal and charge in a straight line, archers keep their distance, bats
 * swoop in groups and guards wait behind a shield. All spend stamina, and one that runs out stands
 * still long enough to be hit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Foe, FoeAction, Vector } from "./types";

import { ARROW, FOE_STAMINA, FOES, SHIELD_BEARER } from "./balance";
import { directionTo, facingOf, FACINGS } from "./combat";
import { isClear, isSolid, SCREEN } from "./floor";
import { move, wayTo } from "./movement";

/** How close two foes can stand, and how close an attack has to pass to hit the character. */
const SPACE = { foes: 17, touch: 12, arrow: 9 } as const;

/** How far away a foe hears the character walk, and hears them run or swing. */
const HEARING = { quiet: 26, loud: 80 } as const;

/** How many foes may prepare a charge at once, so a group stays readable. */
const CHARGERS = 2;

/** Whether a foe already knows the character is there. */
export function isAwake(foe: Foe): boolean {
	return foe.action.kind !== "idle";
}

/** The power of a foe's attack. */
function powerOf(foe: Foe): number {
	return FOES[foe.species].power * foe.might;
}

/** Whether a foe still has a shield, which slows its turns. */
function hasShield(foe: Foe): boolean {
	return foe.shield !== null && foe.shield > 0;
}

/** Whether a foe's shield covers its front: always, attacking and resting too, but off balance. */
export function isGuarding(foe: Foe): boolean {
	return hasShield(foe) && foe.action.kind !== "stagger";
}

/**
 * Whether an idle foe notices the character: hears them close by, and further when they run or
 * swing, or sees them anywhere but behind it with nothing between.
 */
function notices(game: Game, foe: Foe): boolean {
	let { hero, room } = game;
	let distance = Math.hypot(hero.x - foe.x, hero.y - foe.y);
	let loud = (hero.moving && game.running) || hero.action.kind === "swing";
	if (distance < (loud ? HEARING.loud : HEARING.quiet)) return true;
	if (distance > FOES[foe.species].sight) return false;
	let toHero = directionTo(foe, hero);
	let front = FACINGS[foe.facing];
	return toHero.x * front.x + toHero.y * front.y > -0.3 && isClear(room, foe, hero);
}

/** Moves a foe and counts its steps for the animation. */
function walk(game: Game, foe: Foe, direction: Vector, speed: number, seconds: number): boolean {
	let by = { x: direction.x * speed * seconds, y: direction.y * speed * seconds };
	foe.walked += Math.hypot(by.x, by.y);
	return move(game.room, foe, by, { foe: true });
}

/** Keeps foes from standing on top of each other. */
function separate(game: Game, foe: Foe): void {
	for (let other of game.room.foes) {
		if (other === foe) continue;
		let distance = Math.hypot(foe.x - other.x, foe.y - other.y);
		if (distance >= SPACE.foes) continue;
		let away = directionTo(other, foe);
		let share = (SPACE.foes - distance) / 4;
		move(game.room, foe, { x: away.x * share, y: away.y * share }, { foe: true });
	}
}

/** Whether a foe can begin its attack from where it stands. */
function canAttack(game: Game, foe: Foe, distance: number): boolean {
	let { cost, range } = FOES[foe.species];
	if (foe.stamina < cost || distance > range || !isClear(game.room, foe, game.hero)) return false;
	if (foe.species === "archer") return true;
	let preparing = game.room.foes.filter(
		(other) => other.species !== "archer" && other.action.kind === "windup",
	);
	return preparing.length < CHARGERS;
}

/** Turns a foe toward the character; one with a shield takes a moment, which is the way around it. */
function face(foe: Foe, direction: Vector, seconds: number): void {
	let facing = facingOf(direction);
	foe.turning = facing === foe.facing ? 0 : foe.turning + seconds;
	if (foe.species === "guard") {
		let slow = hasShield(foe) ? SHIELD_BEARER.turn : SHIELD_BEARER.bareTurn;
		if (foe.turning < slow) return;
	}
	foe.facing = facing;
	foe.turning = 0;
}

/** The way a bat flies: toward the character, swinging from side to side at its own pace. */
function flutter(foe: Foe, way: Vector, time: number): Vector {
	let turn = Math.sin(time * 4 + foe.id * 2.1) * 1.2;
	let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
	return { x: way.x * cos - way.y * sin, y: way.x * sin + way.y * cos };
}

/** Walks toward the character, or for an archer to a distance and a clear line it can shoot from. */
function hunt(game: Game, foe: Foe, action: FoeAction & { kind: "hunt" }, seconds: number): void {
	let { hero } = game;
	let distance = Math.hypot(hero.x - foe.x, hero.y - foe.y);
	let toHero = directionTo(foe, hero);
	face(foe, toHero, seconds);
	let patience = foe.species === "bat" ? 0.5 + (foe.id % 3) * 0.35 : 0.25;
	let looks = foe.turning === 0;
	if (action.time > patience && looks && canAttack(game, foe, distance)) {
		foe.action = { kind: "windup", time: 0, aim: toHero };
		return;
	}
	let { speed } = FOES[foe.species];
	if (foe.species !== "archer") {
		if (distance <= 26 && isClear(game.room, foe, hero)) return;
		let way = wayTo(game.room, foe, hero);
		if (foe.species === "bat") way = flutter(foe, way, action.time);
		walk(game, foe, way, speed, seconds);
	} else if (!isClear(game.room, foe, hero)) {
		walk(game, foe, wayTo(game.room, foe, hero), speed, seconds);
	} else if (distance < ARROW.near) {
		let away = { x: -toHero.x, y: -toHero.y };
		if (walk(game, foe, away, speed, seconds)) {
			walk(game, foe, { x: -toHero.y, y: toHero.x }, speed, seconds);
		}
	} else if (distance > ARROW.far) {
		walk(game, foe, toHero, speed, seconds);
	}
}

/**
 * Follows the character with the aim for the first part of the signal, then attacks where it aimed. One
 * with a shield follows them only within its front, so walking around it works during the signal too.
 */
function windUp(game: Game, foe: Foe, action: FoeAction & { kind: "windup" }): void {
	let { charge: run, cost, rest, windup } = FOES[foe.species];
	if (action.time < windup * 0.6) {
		let aim = directionTo(foe, game.hero);
		if (!hasShield(foe) || facingOf(aim) === foe.facing) {
			action.aim = aim;
			foe.facing = facingOf(aim);
		}
	}
	if (action.time < windup) return;
	foe.stamina -= cost;
	if (run !== null) {
		foe.action = { kind: "charge", time: 0, aim: action.aim, struck: false };
		game.emit("swing", foe);
		return;
	}
	let velocity = { x: action.aim.x * ARROW.speed, y: action.aim.y * ARROW.speed };
	game.arrows.push({ x: foe.x, y: foe.y - 4, velocity, power: powerOf(foe), returned: false });
	game.emit("shot", foe);
	foe.action = { kind: "rest", time: 0, length: rest };
}

/**
 * Runs in a straight line, hits once, and rests longer after running into a wall. A well-timed block
 * throws it off balance, so its own attack comes back past any shield.
 */
function charge(game: Game, foe: Foe, action: FoeAction & { kind: "charge" }, seconds: number) {
	let { charge: run, rest } = FOES[foe.species];
	let met = walk(game, foe, action.aim, run?.speed ?? 0, seconds);
	let distance = Math.hypot(game.hero.x - foe.x, game.hero.y - foe.y);
	if (!action.struck && distance < SPACE.touch) {
		action.struck = true;
		let parried = game.strikeHero({ power: powerOf(foe), direction: action.aim }) === "parried";
		if (parried) {
			foe.action = { kind: "stagger", time: 0, length: 0, push: { x: 0, y: 0 } };
			game.returnHit(foe, action.aim);
			return;
		}
	}
	if (met || action.time >= (run?.time ?? 0)) {
		foe.action = { kind: "rest", time: 0, length: met ? rest * 1.8 : rest };
	}
}

/** Advances one foe by a step. */
export function stepFoe(game: Game, foe: Foe, seconds: number): void {
	let { action } = foe;
	action.time += seconds;
	if (action.kind !== "windup" && action.kind !== "charge") {
		foe.stamina = Math.min(100, foe.stamina + FOE_STAMINA.perSecond * seconds);
	}
	switch (action.kind) {
		case "idle":
			if (notices(game, foe)) game.alert();
			break;
		case "hunt":
			hunt(game, foe, action, seconds);
			break;
		case "windup":
			windUp(game, foe, action);
			break;
		case "charge":
			charge(game, foe, action, seconds);
			break;
		case "rest": {
			let tired = foe.stamina < FOES[foe.species].cost;
			if (tired) action.length = Infinity;
			let recovered = action.length === Infinity && foe.stamina >= FOE_STAMINA.ready;
			if (recovered || action.time >= action.length) foe.action = { kind: "hunt", time: 0 };
			break;
		}
		case "stagger": {
			let fading = Math.max(0, 1 - action.time / 0.16);
			move(
				game.room,
				foe,
				{ x: action.push.x * fading * seconds, y: action.push.y * fading * seconds },
				{ foe: true },
			);
			if (action.time >= action.length) foe.action = { kind: "hunt", time: 0 };
			break;
		}
	}
	separate(game, foe);
}

/** Whether a foe is resting because its stamina ran out. */
export function isTired(foe: Foe): boolean {
	return foe.action.kind === "rest" && foe.action.length === Infinity;
}

/**
 * Moves the arrows, and lands them on the character, on a foe when returned, or on a wall. Once the
 * character falls the fight is over, and none is left in the air.
 */
export function stepArrows(game: Game, seconds: number): void {
	let flying = game.arrows.filter((arrow) => {
		arrow.x += arrow.velocity.x * seconds;
		arrow.y += arrow.velocity.y * seconds;
		let outside = arrow.x < 0 || arrow.y < 0 || arrow.x > SCREEN.width || arrow.y > SCREEN.height;
		if (outside || isSolid(game.room, arrow.x, arrow.y)) return false;

		let direction = directionTo({ x: 0, y: 0 }, arrow.velocity);
		if (arrow.returned) {
			let foe = game.room.foes.find(
				(other) => Math.hypot(other.x - arrow.x, other.y - 4 - arrow.y) < SPACE.arrow + 2,
			);
			if (foe === undefined) return true;
			game.returnHit(foe, direction);
			return false;
		}

		let { hero } = game;
		if (Math.hypot(hero.x - arrow.x, hero.y - 4 - arrow.y) >= SPACE.arrow) return true;
		let result = game.strikeHero({ power: arrow.power, direction });
		if (result === "missed" || result === "dodged") return true;
		if (result !== "parried") return false;
		arrow.velocity = { x: -arrow.velocity.x * 1.4, y: -arrow.velocity.y * 1.4 };
		arrow.returned = true;
		return true;
	});
	game.arrows = game.hero.action.kind === "fallen" ? [] : flying;
}
