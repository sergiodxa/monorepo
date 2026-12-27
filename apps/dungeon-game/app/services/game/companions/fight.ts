/**
 * How companions live, step by step, each in their own way: they wait for the character to strike first, go
 * for the foes around them, show their signature move before it opens one, and only defend themselves beside
 * a character who does not fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion } from "../allies/state";
import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { ALLY_TIMES, ALONE } from "../allies/balance";
import {
	canReach,
	DART_HEIGHT,
	distanceOf,
	follow,
	nearestThreat,
	separate,
	stepAside,
	turnTo,
	walk,
} from "../allies/walking";
import { WOUNDS } from "../balance";
import { carefulWay } from "../caution/paths";
import { directionTo, FACINGS, facingOf } from "../combat";
import { isAwake, isDodging } from "../foes/state";
import { isBlocked, move } from "../movement";
import { isInSight } from "../world/geometry";

import { COMPANION, HELPER, ROLL, SIGNATURE, STANDS } from "./balance";
import {
	hitWithCompanion,
	isForCompanions,
	isKeptForHero,
	leftToHero,
	stepOpenings,
} from "./blows";
import { lookOut, stepOff } from "./dodging";
import { holdOut } from "./kneeling";
import { between } from "./mate";
import { speakUp } from "./voice";

/** What the foe somebody already fights is worth over the rest. */
const STAYS_ON = 0.7;

/** What a foe with nothing left but what the character has to take counts as further, in pixels. */
const DONE = 400;

/** The share of its signal somebody follows their foe for, and of their reach they want to be within. */
const FOLLOWS = 0.75;
const CLOSES = 0.6;

/** How far a foe has to get for somebody to drop the blow they prepare, in times their reach. */
const GIVES_UP = 1.7;

/** How far ahead of an aiming character, and how far to each side, their shot goes by. */
const LINE = { far: 150, half: 9 } as const;

/** Whether the companions attack: the character struck first in this room, and has not stopped since. */
export function isFighting({ leftAlone, room, struckIn }: Game): boolean {
	return struckIn === room && leftAlone < ALONE.grace;
}

/** Whether somebody of a way looks after the character's own fight before theirs. */
function isBeside({ mate }: Companion): boolean {
	return mate.style.way === "guard" || mate.style.way === "quick";
}

/** The foe somebody goes for: the nearest, or the one nearest to the character for whoever fights beside them. */
function chooseFoe(game: Game, ally: Companion): Foe | null {
	let { hero, room } = game;
	let best: Foe | null = null;
	let least = Infinity;
	for (let foe of room.foes) {
		if (!isForCompanions(game, foe) || distanceOf(hero, foe) > STANDS.fights) continue;
		let far = distanceOf(isBeside(ally) ? hero : ally, foe);
		if (!isInSight(room, ally, foe)) far += STANDS.around;
		if (foe === ally.target) far *= STAYS_ON;
		if (isKeptForHero(foe) && foe.life <= leftToHero(foe) + 1e-6) far += DONE;
		if (far >= least) continue;
		[best, least] = [foe, far];
	}
	return best;
}

/** Gives ground to a foe that is too near, to a side when there is a wall behind. Answers whether they did. */
function giveGround(game: Game, ally: Companion, keeps: number, seconds: number): boolean {
	let threat = nearestThreat(game, ally, keeps);
	if (threat === null) return false;
	let away = directionTo(threat, ally);
	let { speed } = ally.form;
	if (walk(game, ally, away, speed, seconds)) {
		walk(game, ally, { x: -away.y, y: away.x }, speed, seconds);
	}
	ally.facing = facingOf(directionTo(ally, threat));
	return true;
}

/** Steps to a side of where the character aims a bow or a spell. Answers whether they had to. */
function clearLine(game: Game, ally: Companion, seconds: number): boolean {
	let { hero, magic } = game;
	let isDrawing = hero.action.kind === "charge" && hero.action.weapon === "bow";
	if (!isDrawing && magic.aimed === null) return false;
	let way = magic.aimed?.direction ?? hero.aim ?? FACINGS[hero.facing];
	let [x, y] = [ally.x - hero.x, ally.y - hero.y];
	let ahead = x * way.x + y * way.y;
	let off = x * -way.y + y * way.x;
	if (ahead < 0 || ahead > LINE.far || Math.abs(off) > LINE.half) return false;
	let side = off >= 0 ? 1 : -1;
	walk(game, ally, { x: -way.y * side, y: way.x * side }, ally.form.speed, seconds);
	return true;
}

/** Stands by the character: on guard with foes around, and otherwise going where they go. */
function standBy(game: Game, ally: Companion, seconds: number): void {
	let { hero, room } = game;
	let isTense = room.foes.some(isAwake);
	if (!isTense) ally.life = Math.min(1, ally.life + COMPANION.heals * seconds);
	let isFar = distanceOf(ally, hero) > STANDS.defends;
	if (isTense && !isFar) {
		let hasShield = ally.form.guards.front < 1;
		let foe = nearestThreat(game, ally, STANDS.fights);
		if (foe !== null) ally.facing = facingOf(directionTo(ally, foe));
		if (!hasShield && giveGround(game, ally, STANDS.room, seconds)) return;
		stepAside(game, ally, seconds);
		return;
	}
	follow(game, ally, seconds, carefulWay);
	stepAside(game, ally, seconds);
}

/** Where somebody goes to strike a foe: up to it, or behind it for whoever fights quick. */
function spotBy(game: Game, ally: Companion, foe: Foe): Vector {
	let { form, mate } = ally;
	if (mate.style.way !== "quick" || mate.flanked >= STANDS.flanks) return foe;
	let way = directionTo(game.hero, foe);
	let spot = { x: foe.x + way.x * form.reach * 0.7, y: foe.y + way.y * form.reach * 0.7 };
	return isBlocked(game, spot) ? foe : spot;
}

/** Whether somebody uses their signature move on a foe now: it is ready, and the character near enough to follow. */
function isTimeToSign({ hero }: Game, { mate }: Companion, foe: Foe): boolean {
	return mate.waits <= 0 && distanceOf(hero, foe) <= SIGNATURE.within;
}

/** Begins an attack on a foe, whose signal is longer for the signature move. */
function ready(game: Game, ally: Companion, foe: Foe): void {
	let { mate } = ally;
	let { who } = mate;
	let aim = directionTo(ally, foe);
	mate.flanked = 0;
	mate.isSigning = isTimeToSign(game, ally, foe);
	ally.facing = facingOf(aim);
	turnTo(ally, { kind: "windup", time: 0, aim });
	game.emit(mate.isSigning ? "companion-signal" : "ally-ready", ally, { who });
}

/** Goes for a foe, and begins an attack once it is within reach. */
function approach(game: Game, ally: Companion, foe: Foe, seconds: number): void {
	let { form, mate } = ally;
	if (form.shot !== undefined && giveGround(game, ally, form.shot.keeps * 0.6, seconds)) return;
	let isNear = distanceOf(ally, foe) <= (form.shot === undefined ? form.reach - 3 : form.reach);
	let spot = spotBy(game, ally, foe);
	let isPlaced = spot === foe || distanceOf(ally, spot) < 8;
	if (isNear && canReach(game, ally, foe) && isPlaced) {
		if (!isDodging(foe)) ready(game, ally, foe);
		return;
	}
	if (spot !== foe) mate.flanked += seconds;
	let way = carefulWay(game.room, ally, spot);
	walk(game, ally, way, form.speed, seconds);
	ally.facing = facingOf(isNear ? directionTo(ally, foe) : way);
}

/** Between attacks: looks out, and fights or stands by the character. */
function live(game: Game, ally: Companion, seconds: number): void {
	if (lookOut(game, ally, seconds)) return;
	ally.target = isFighting(game) ? chooseFoe(game, ally) : null;
	if (ally.target === null && stepOff(game, ally, seconds)) return;
	if (clearLine(game, ally, seconds)) return;
	if (ally.target === null) standBy(game, ally, seconds);
	else approach(game, ally, ally.target, seconds);
}

/** Lets a shot go, from the hand of who shoots it or from where their helper waits. */
function shoot(game: Game, ally: Companion, aim: Vector, foe: Foe | null): void {
	let { form, mate } = ally;
	let { range, speed } = form.shot!;
	let from = mate.helper ?? ally;
	let way = mate.helper === null || foe === null ? aim : directionTo(from, foe);
	game.darts.push({
		owner: ally,
		x: from.x,
		y: from.y - DART_HEIGHT,
		velocity: { x: way.x * speed, y: way.y * speed },
		left: range,
		target: foe,
		passed: new Set(),
		through: 0,
		...(mate.isSigning ? { isOpener: true } : {}),
	});
	game.emit("ally-cast", ally, { who: mate.who });
}

/** Lands a blow on whoever is ahead. The signature move of a heavy weapon reaches all around, and opens only its foe. */
function strike(game: Game, ally: Companion, aim: Vector, target: Foe | null): void {
	let { form, mate } = ally;
	let { arc, reach } = form;
	let isAround = mate.isSigning && mate.style.way === "heavy";
	game.emit("ally-swing", ally, { who: mate.who });
	let opened = false;
	let near = game.room.foes.filter((foe) => {
		let far = distanceOf(ally, foe);
		if (isAround && far <= SIGNATURE.around) return true;
		let way = directionTo(ally, foe);
		return far <= reach + 4 && (far < 10 || way.x * aim.x + way.y * aim.y >= Math.cos(arc));
	});
	near.sort((one, other) => Number(other === target) - Number(one === target));
	for (let foe of near) {
		let isOpener = mate.isSigning && !opened;
		let direction = directionTo(ally, foe);
		if (hitWithCompanion(game, ally, foe, { direction, isOpener })) opened = true;
	}
	if (isAround) game.emit("ally-slam", ally, { who: mate.who, radius: SIGNATURE.around });
}

/** Follows the foe with the aim and the feet through a signal, and lands the attack as it ends. */
function windUp(game: Game, ally: Companion, seconds: number): void {
	let { action, form, mate, target } = ally;
	if (action.kind !== "windup") return;
	let length = mate.isSigning ? SIGNATURE.windup[mate.style.way] : form.windup;
	let isThere = target !== null && isForCompanions(game, target) && game.room.foes.includes(target);
	if (!isThere || (!isFighting(game) && !mate.isSigning)) {
		mate.isSigning = false;
		turnTo(ally, { kind: "free", time: 0 });
		return;
	}
	if (action.time < length * FOLLOWS) {
		if (distanceOf(ally, target!) > form.reach * GIVES_UP) {
			mate.isSigning = false;
			turnTo(ally, { kind: "free", time: 0 });
			return;
		}
		action.aim = directionTo(ally, target!);
		ally.facing = facingOf(action.aim);
		if (distanceOf(ally, target!) > form.reach * CLOSES)
			walk(game, ally, action.aim, form.presses, seconds);
	}
	if (action.time < length) return;
	let { aim } = action;
	turnTo(ally, { kind: "strike", time: 0, aim, struck: new Set() });
	if (form.shot === undefined) strike(game, ally, aim, target);
	else shoot(game, ally, aim, target);
	if (mate.isSigning) mate.waits = between(mate.random, SIGNATURE.waits);
}

/** Runs what somebody is doing for a step. */
function stepAction(game: Game, ally: Companion, seconds: number): void {
	let { action, form, mate } = ally;
	switch (action.kind) {
		case "kneel":
			holdOut(game, ally);
			return;
		case "windup":
			windUp(game, ally, seconds);
			return;
		case "strike":
			if (action.time < form.strike) return;
			ally.turn++;
			mate.isSigning = false;
			turnTo(ally, { kind: "rest", time: 0 });
			return;
		case "rest":
			if (action.time >= form.rest) turnTo(ally, { kind: "free", time: 0 });
			else if (!lookOut(game, ally, seconds) && !clearLine(game, ally, seconds)) {
				if (form.shot !== undefined) giveGround(game, ally, form.shot.keeps, seconds);
				stepAside(game, ally, seconds);
			}
			return;
		case "roll": {
			let far = ROLL.speed * seconds;
			move(game.room, ally, { x: action.way.x * far, y: action.way.y * far }, { foe: true });
			if (action.time >= ROLL.time) turnTo(ally, { kind: "free", time: 0 });
			return;
		}
		case "stagger": {
			let fading = Math.max(0, 1 - action.time / 0.16) * seconds;
			let by = { x: action.push.x * fading, y: action.push.y * fading };
			move(game.room, ally, by, { foe: true });
			mate.isSigning = false;
			if (action.time >= ALLY_TIMES.stagger) turnTo(ally, { kind: "free", time: 0 });
			return;
		}
		default:
			live(game, ally, seconds);
	}
}

/** Keeps the helper of a caller beside them, or with what they sent it to do. */
function stepHelper(game: Game, ally: Companion, seconds: number): void {
	let { helper } = ally.mate;
	if (helper === null) return;
	let sent = game.darts.find(({ owner }) => owner === ally);
	let front = FACINGS[ally.facing];
	let side = ally.facing === "left" || ally.facing === "right" ? { x: 0, y: 1 } : { x: 1, y: 0 };
	let spot =
		sent === undefined
			? {
					x: ally.x + side.x * HELPER.beside - front.x * HELPER.behind,
					y: ally.y + side.y * 4 - front.y * 4,
				}
			: { x: sent.x, y: sent.y + DART_HEIGHT };
	let far = distanceOf(helper, spot);
	if (far < 1) return;
	let way = directionTo(helper, spot);
	let steps = sent === undefined ? Math.min(far, HELPER.returns * seconds) : far;
	helper.x += way.x * steps;
	helper.y += way.y * steps;
	helper.walked += steps;
	helper.facing = far > 3 ? facingOf(way) : ally.facing;
}

/** Advances a companion by a step. */
export function stepCompanion(game: Game, ally: Companion, seconds: number): void {
	let { mate } = ally;
	ally.safe = Math.max(0, ally.safe - seconds);
	ally.sinceHit += seconds;
	ally.action.time += seconds;
	mate.winded = Math.max(0, mate.winded - seconds);
	if (isFighting(game)) mate.waits = Math.max(0, mate.waits - seconds);
	mate.isBraced = false;
	stepAction(game, ally, seconds);
	stepHelper(game, ally, seconds);
	let isBusy =
		ally.action.kind === "kneel" || (ally.action.kind === "free" && ally.target !== null);
	if (!isBusy) separate(game, ally);
}

/** Runs what the companions share: the openings of the room, and a word for a character about to fall. */
export function stepCompany(game: Game, seconds: number): void {
	stepOpenings(game, seconds);
	let { hero, voices } = game;
	let isHurt = hero.wounds >= WOUNDS - 1;
	if (isHurt && !voices.isHurtTold) voices.isHurtTold = speakUp(game, "hero-hurt");
	else if (!isHurt) voices.isHurtTold = false;
}
