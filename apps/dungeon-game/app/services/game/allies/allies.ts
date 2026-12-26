/**
 * How allies live, step by step: they follow the character, go for the foes near them, signal each strike
 * before it lands and rest after it. They step aside for the character and never stand in a doorway.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { directionTo, facingOf } from "../combat";
import { isAwake, isBeaten, isDodging, isUnseen } from "../foes/state";
import { reflects } from "../foes/traits";
import { isKeptQuiet, isLeftToAllies, isLeftToHero } from "../growth/missions";
import { knownSpell } from "../magic/progress";
import { isBlocked, move, wayTo } from "../movement";
import { wade } from "../world/conditions";
import { isInSight, isWall } from "../world/geometry";

import type { LeapNumbers, PounceNumbers, ShotNumbers } from "./ally";
import type { Ally, AllyAction, AllyOrder, Dart } from "./state";

import {
	ALLY_EFFECTS,
	ALLY_TIMES,
	ALONE,
	CATCHES_UP,
	COMPANY,
	LEASH,
	ORDERS,
	STARTS,
} from "./balance";
import { chooseForm, goThrough, isLasting } from "./blows";
import { placeBeside } from "./company";
import { burstAround, hitFoe, stepAnswers, wither } from "./hits";
import { flash, stepPresence } from "./presence";
import { comeOut, goOn, shareOn } from "./stalks";
import { hasEffect } from "./state";
import { numbersFor } from "./twin";

/** What the foe an ally already fights is worth over the rest. */
const STAYS_ON = 0.7;

/** The share of its signal an ally follows its target for, and of its reach it wants to be within. */
const FOLLOWS = 0.8;
const CLOSES = 0.6;

/** How far a foe has to get for an ally to drop the blow it prepares, in times its reach. */
const GIVES_UP = 1.7;

/** How high over its feet an ally shoots, and the room its dart wants on each side, in pixels. */
const DART_HEIGHT = 4;
const DART_LANE = 3;

/** What a foe out of sight, behind a pillar or around a corner, counts as further. */
const AROUND = 60;

/** Moves an ally, and counts its steps. Answers whether it met something solid. */
function walk(game: Game, ally: Ally, way: Vector, speed: number, seconds: number): boolean {
	let pace = ally.form.flies === true ? 1 : wade(game.room, ally);
	let far = speed * seconds * pace;
	ally.walked += far;
	return move(game.room, ally, { x: way.x * far, y: way.y * far }, { foe: true });
}

/** How far apart two figures are. */
function distanceOf(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/**
 * Whether an ally can hurt a foe: in the open and still fighting. One that has noticed nobody is safe only
 * where the character has to go unnoticed, unless they sent the ally at it.
 */
function isFair({ progress, room }: Game, { order }: Ally, foe: Foe): boolean {
	if (isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) return false;
	return (
		isAwake(foe) ||
		foe === order?.foe ||
		(foe.action.kind === "idle" && !isKeptQuiet(progress.god, room))
	);
}

/**
 * Whether an ally goes for a foe: anywhere around the character once it is awake, and only near them and in
 * sight while it has noticed nobody, so allies never run ahead and wake a room. One that stays with the
 * character goes only for those that come near them.
 */
function isWithinReach({ hero, room }: Game, ally: Ally, foe: Foe): boolean {
	let far = distanceOf(hero, foe);
	let { stays } = ally.form;
	if (stays !== undefined) return isAwake(foe) && far <= stays;
	if (isAwake(foe)) return far <= LEASH.fights;
	return far <= STARTS.near && (isInSight(room, hero, foe) || isInSight(room, ally, foe));
}

/** Whether an ally has to stay on the spot it was sent to. */
function isHolding({ form, order }: Ally): boolean {
	return order !== null && order.foe === null && form.shot?.holds === true;
}

/**
 * Whether an ally sees a foe and, if it shoots, its dart has a clear lane there. A dart flies higher than the
 * feet of whoever shoots it, and meets the corner of a pillar that a look goes past.
 */
function canReach({ room }: Game, ally: Ally, foe: Foe): boolean {
	if (!isInSight(room, ally, foe)) return false;
	if (ally.form.shot === undefined) return true;
	let way = directionTo(ally, foe);
	return [-DART_LANE, DART_LANE].every((side) => {
		let edge = ({ x, y }: Vector) => ({ x: x - way.y * side, y: y - DART_HEIGHT + way.x * side });
		return isInSight(room, edge(ally), edge(foe));
	});
}

/** Whether an ally that stays where it rose has a foe at the distance it shoots from, and in sight. */
function isInShot(game: Game, ally: Ally, foe: Foe): boolean {
	return distanceOf(ally, foe) <= ally.form.reach && canReach(game, ally, foe);
}

/** Whether an ally is still on its way to the spot it has to hold, with a way there left. */
function isBound(ally: Ally): boolean {
	let { order } = ally;
	if (order === null || !isHolding(ally)) return false;
	return order.idle < ORDERS.blocked && distanceOf(ally, order.spot) > ORDERS.arrives;
}

/**
 * Whether a foe is near enough to the spot an ally was sent to for it to fight it there; for one that holds
 * the spot, whether it can shoot it from where it is.
 */
function isAroundSpot(game: Game, ally: Ally, spot: Vector, foe: Foe): boolean {
	let { room } = game;
	if (isHolding(ally)) return isInShot(game, ally, foe);
	if (distanceOf(spot, foe) > ORDERS.around) return false;
	return isInSight(room, spot, foe) || isInSight(room, ally, foe);
}

/**
 * The foe an ally goes for: the one it was sent at, the nearest around the spot it was sent to, or the
 * nearest to it that is not too far from the character.
 */
function chooseTarget(game: Game, ally: Ally): Foe | null {
	let { room } = game;
	let { order } = ally;
	let { hunts, roams = Infinity } = ally.form;
	let sent = order?.foe ?? null;
	if (sent !== null && isFair(game, ally, sent) && !isLeftToHero(game, sent)) return sent;
	let spot = order !== null && sent === null ? order.spot : null;
	let best: Foe | null = null;
	let least = Infinity;
	for (let foe of room.foes) {
		if (!isFair(game, ally, foe) || isLeftToHero(game, foe)) continue;
		if (ally.form.isRooted === true && !isInShot(game, ally, foe)) continue;
		let isNear =
			spot === null ? isWithinReach(game, ally, foe) : isAroundSpot(game, ally, spot, foe);
		if (!isNear || (spot === null && distanceOf(ally, foe) > roams)) continue;
		let far = distanceOf(ally, foe) + (isInSight(room, ally, foe) ? 0 : AROUND);
		if (foe === ally.target) far *= STAYS_ON;
		if (hunts !== undefined && distanceOf(game.hero, foe) >= hunts.from) far *= hunts.counts;
		if (far >= least) continue;
		[best, least] = [foe, far];
	}
	return best;
}

/** Starts something else. */
function turnTo(ally: Ally, action: AllyAction): void {
	ally.action = action;
}

/** Puts an ally that was left behind beside the character. */
function catchUp(game: Game, ally: Ally): void {
	Object.assign(ally, placeBeside(game, game.hero));
	Object.assign(ally, { stuck: 0, target: null });
	game.emit("ally-back", ally, { ally: ally.kind });
}

/** Goes after the character, faster the further they are, and waits near them. */
function follow(game: Game, ally: Ally, seconds: number): void {
	let { hero, room } = game;
	let distance = distanceOf(ally, hero);
	if (distance <= COMPANY.near) {
		ally.stuck = 0;
		return;
	}
	let way = wayTo(room, ally, hero);
	let { speed } = ally.form;
	let hurry = distance > LEASH.far ? LEASH.runs : 1;
	walk(game, ally, way, speed * hurry, seconds);
	ally.facing = facingOf(way);
	let isCloser = distanceOf(ally, hero) < distance - speed * seconds * 0.2;
	ally.stuck = isCloser || distance < LEASH.far ? 0 : ally.stuck + seconds;
	if (distance > CATCHES_UP.far || ally.stuck > CATCHES_UP.stuck) catchUp(game, ally);
}

/**
 * Goes to the spot an ally was sent to and waits there. After a while with nobody to fight, or without
 * getting any closer, the order ends and it goes back to the character.
 */
function goTo(game: Game, ally: Ally, order: AllyOrder, seconds: number): void {
	let distance = distanceOf(ally, order.spot);
	let isThere = distance <= ORDERS.arrives;
	if (!isThere) {
		let way = wayTo(game.room, ally, order.spot);
		let { speed } = ally.form;
		walk(game, ally, way, speed, seconds);
		ally.facing = facingOf(way);
		isThere = distanceOf(ally, order.spot) > distance - speed * seconds * 0.2;
	}
	if (isThere) order.idle += seconds;
	if (order.idle >= ORDERS.waits) ally.order = null;
}

/**
 * Has an ally that never walks answer an order: it comes out of the ground beside the spot or the foe it
 * was sent at, unless it can already shoot that foe from where it is.
 */
function riseAt(game: Game, ally: Ally, { foe, spot }: AllyOrder): void {
	if (foe !== null && isInShot(game, ally, foe)) return;
	game.emit("ally-left", ally, { ally: ally.kind });
	Object.assign(ally, placeBeside(game, foe ?? spot));
	turnTo(ally, { kind: "rise", time: 0 });
	if (foe === null) ally.order = null;
	game.emit("ally-rose", ally, { ally: ally.kind });
}

/** Ends the order of an ally once the foe it was sent at has fallen, given up or gone. */
function heed({ room }: Game, ally: Ally): void {
	let foe = ally.order?.foe ?? null;
	if (foe !== null && (isBeaten(foe) || !room.foes.includes(foe))) ally.order = null;
}

/** Steps out of the character's way, to the side they are not walking to. */
function stepAside(game: Game, ally: Ally, seconds: number): void {
	let { hero } = game;
	if (distanceOf(ally, hero) >= COMPANY.aside) return;
	let away = directionTo(hero, ally);
	let { speed } = ally.form;
	if (walk(game, ally, away, speed, seconds)) {
		walk(game, ally, { x: -away.y, y: away.x }, speed, seconds);
	}
}

/** Keeps the allies from standing on top of each other. */
function separate(game: Game, ally: Ally): void {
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

/**
 * Goes up to a foe, or to where it can shoot it, and begins a strike once it reaches; one that stalks comes
 * out behind it instead.
 */
function fight(game: Game, ally: Ally, target: Foe, seconds: number): void {
	ally.leapt = [];
	chooseForm(ally, target);
	if (comeOut(game, ally, target)) return;
	let { reach, speed } = ally.form;
	let distance = distanceOf(ally, target);
	let toFoe = directionTo(ally, target);
	let isSeen = canReach(game, ally, target);
	let isNear = distance <= (ally.form.shot ? reach : reach - 3);
	if (isNear && isSeen && !isDodging(target)) {
		ally.facing = facingOf(toFoe);
		turnTo(ally, { kind: "windup", time: 0, aim: toFoe });
		game.emit("ally-ready", ally, { ally: ally.kind });
		return;
	}
	if (isNear && isSeen) return;
	let way = wayTo(game.room, ally, target);
	walk(game, ally, way, speed, seconds);
	ally.facing = facingOf(way);
}

/** The nearest foe that fights and is closer to an ally than it likes, or null. */
function nearestThreat({ room }: Game, ally: Ally, keeps: number): Foe | null {
	let near = room.foes.filter(
		(foe) => isAwake(foe) && !isBeaten(foe) && !isUnseen(foe) && distanceOf(ally, foe) <= keeps,
	);
	return near.sort((one, other) => distanceOf(ally, one) - distanceOf(ally, other))[0] ?? null;
}

/** Steps back between two shots from a foe that came too close, unless the ally has a spot to hold. */
function giveGround(game: Game, ally: Ally, seconds: number): void {
	let shot = ally.form.shot;
	if (shot === undefined || isHolding(ally)) return;
	let threat = nearestThreat(game, ally, shot.keeps);
	if (threat === null) return;
	let away = directionTo(threat, ally);
	let { speed } = ally.form;
	if (walk(game, ally, away, speed, seconds)) {
		walk(game, ally, { x: -away.y, y: away.x }, speed, seconds);
	}
}

/** Whether a foe ran past an ally's blow while it was on its way, so it is worth starting again. */
function hasGotAway(ally: Ally, target: Foe): boolean {
	return distanceOf(ally, target) > ally.form.reach * GIVES_UP;
}

/** Follows the foe an ally is about to strike with its aim and its feet, until its blow is decided. */
function press(game: Game, ally: Ally, target: Foe, seconds: number): Vector {
	let { presses, reach } = ally.form;
	let aim = directionTo(ally, target);
	ally.facing = facingOf(aim);
	if (distanceOf(ally, target) > reach * CLOSES) walk(game, ally, aim, presses, seconds);
	return aim;
}

/** Shoots what an ally throws, two at once when its spell has learned to. */
function shoot(game: Game, ally: Ally, { range, speed, spread }: ShotNumbers, aim: Vector): void {
	let count = hasEffect(ally, "multiply") ? 2 : (ally.form.shot?.count ?? 1);
	for (let index = 0; index < count; index++) {
		let turn = (index - (count - 1) / 2) * spread;
		let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
		let way = { x: aim.x * cos - aim.y * sin, y: aim.x * sin + aim.y * cos };
		game.darts.push({
			owner: ally,
			x: ally.x,
			y: ally.y - DART_HEIGHT,
			velocity: { x: way.x * speed, y: way.y * speed },
			left: range,
			target: ally.target,
			passed: new Set(),
			through: hasEffect(ally, "pierce") ? ALLY_EFFECTS.through : 0,
		});
	}
	game.emit("ally-cast", ally, { ally: ally.kind });
}

/** Begins an attack that goes on for a while; one that runs also hits the foe it was signaled at. */
function setOut(game: Game, ally: Ally): void {
	ally.leapt = [];
	if (ally.form.shot === undefined) game.emit("ally-swing", ally, { ally: ally.kind });
}

/**
 * Pounces for a step along its aim, and hits whoever it touches. The first foe stops it, unless its spell has
 * it go through them.
 */
function pounceOn(
	game: Game,
	ally: Ally,
	{ aim, isAgain, struck }: AllyAction & { kind: "strike" },
	{ pounce, seconds }: { pounce: PounceNumbers; seconds: number },
): void {
	if (struck.size > 0 && !hasEffect(ally, "pierce")) return;
	walk(game, ally, aim, pounce.speed, seconds);
	let share = isAgain === true ? ALLY_EFFECTS.again.share : 1;
	for (let foe of game.room.foes.slice()) {
		if (struck.has(foe) || distanceOf(ally, foe) > pounce.radius) continue;
		if (!isFair(game, ally, foe) || isDodging(foe)) continue;
		struck.add(foe);
		let landed = hitFoe(game, ally, foe, { direction: aim, share });
		if (landed && ally.stuns <= 0) ally.stuns = ALLY_EFFECTS.stunEvery;
		if (!hasEffect(ally, "pierce")) return;
	}
}

/** Ends a strike: one that leaps twice signals the second at once while its foe stands, and any other rests. */
function settle(game: Game, ally: Ally, { aim, isAgain }: AllyAction & { kind: "strike" }): void {
	let { pounce, windup } = ally.form;
	let { target } = ally;
	let isStanding = target !== null && game.room.foes.includes(target) && isFair(game, ally, target);
	if (pounce !== undefined && hasEffect(ally, "multiply") && isAgain !== true && isStanding) {
		let time = windup * (1 - ALLY_EFFECTS.again.windup);
		turnTo(ally, { kind: "windup", time, aim, isAgain: true });
		return;
	}
	ally.turn++;
	turnTo(ally, { kind: "rest", time: 0 });
}

/** Lands the strike of an ally: what it shoots leaves, and a blade or a fist hits whoever is ahead. */
function land(game: Game, ally: Ally, aim: Vector): void {
	if (isLasting(ally)) {
		setOut(game, ally);
		return;
	}
	let { pounce, shot } = ally.form;
	if (shot !== undefined) {
		shoot(game, ally, shot, aim);
		return;
	}
	let { arc, flashes, ground = 0, reach } = ally.form;
	if (flashes !== undefined) {
		if (flash(game, ally, flashes) && ally.stuns <= 0) ally.stuns = ALLY_EFFECTS.stunEvery;
		return;
	}
	game.emit("ally-swing", ally, { ally: ally.kind });
	if (pounce !== undefined) return;
	let isGround = ground > 0 && hasEffect(ally, "area");
	let landed = false;
	for (let foe of game.room.foes.slice()) {
		let distance = distanceOf(ally, foe);
		let toFoe = directionTo(ally, foe);
		let isAhead = distance < 10 || toFoe.x * aim.x + toFoe.y * aim.y >= Math.cos(arc);
		let isReached = isGround ? distance <= ground : distance <= reach + 4 && isAhead;
		if (isReached && isFair(game, ally, foe))
			landed =
				hitFoe(game, ally, foe, { direction: toFoe, share: shareOn(ally, foe, toFoe) }) || landed;
	}
	if (landed && ally.stuns <= 0) ally.stuns = ALLY_EFFECTS.stunEvery;
	if (isGround) game.emit("ally-slam", ally, { ally: ally.kind, radius: ground });
}

/**
 * Between strikes: chooses who to fight, or stays with the character. On its way to a foe it passes
 * through its friends, so whoever stands between them never holds it back.
 */
function live(game: Game, ally: Ally, seconds: number): void {
	let { form, order } = ally;
	if (form.isStill === true) return;
	let isRooted = form.isRooted === true;
	if (isRooted && order !== null) riseAt(game, ally, order);
	if (ally.action.kind === "rise") return;
	ally.target = isBound(ally) ? null : chooseTarget(game, ally);
	if (ally.target !== null) {
		if (order !== null) order.idle = 0;
		fight(game, ally, ally.target, seconds);
		return;
	}
	if (isRooted) return;
	if (order !== null && order.foe === null) goTo(game, ally, order, seconds);
	else {
		follow(game, ally, seconds);
		stepAside(game, ally, seconds);
	}
}

/** Where an ally that leaps at a foe lands: on its own side of it, and right by it. */
function landingBy(ally: Ally, foe: Foe, lands: number): Vector {
	let aim = directionTo(ally, foe);
	return { x: foe.x - aim.x * lands, y: foe.y - aim.y * lands };
}

/**
 * The nearest foe an ally can leap to: one it has not gone for since its last signal, with room beside it.
 */
function nextToLeap(game: Game, ally: Ally, { lands, reach }: LeapNumbers): Foe | null {
	let near = game.room.foes.filter(
		(foe) =>
			!ally.leapt.includes(foe) &&
			isAwake(foe) &&
			isFair(game, ally, foe) &&
			!isDodging(foe) &&
			!isLeftToHero(game, foe) &&
			distanceOf(ally, foe) <= reach &&
			isInSight(game.room, ally, foe) &&
			!isBlocked(game, landingBy(ally, foe, lands)),
	);
	return near.sort((one, other) => distanceOf(ally, one) - distanceOf(ally, other))[0] ?? null;
}

/**
 * Leaps beside the next foe and strikes it at once, for an ally that goes from one to another: a single
 * signal is enough for all of them, and nothing reaches it on the way. Answers whether it did.
 */
function leapOn(game: Game, ally: Ally): boolean {
	let { leaps } = ally.form;
	if (leaps === undefined) return false;
	if (ally.leapt.length > (hasEffect(ally, "bounce") ? leaps.more : leaps.count)) return false;
	let foe = nextToLeap(game, ally, leaps);
	if (foe === null) return false;
	let aim = directionTo(ally, foe);
	let spot = landingBy(ally, foe, leaps.lands);
	game.emit("ally-leap", ally, { ally: ally.kind, to: spot });
	Object.assign(ally, spot, { target: foe, facing: facingOf(aim) });
	ally.leapt.push(foe);
	ally.safe = Math.max(ally.safe, ally.form.strike);
	turnTo(ally, { kind: "strike", time: 0, aim, struck: new Set() });
	land(game, ally, aim);
	return true;
}

/** Runs what an ally is doing for a step. */
function stepAction(game: Game, ally: Ally, seconds: number): void {
	let { action } = ally;
	let { pounce, rest, strike, windup } = ally.form;
	switch (action.kind) {
		case "rise":
			if (action.time >= ALLY_TIMES.rise) turnTo(ally, { kind: "free", time: 0 });
			return;
		case "free":
			live(game, ally, seconds);
			return;
		case "windup": {
			let { target } = ally;
			if (target !== null && action.time < windup * FOLLOWS && game.room.foes.includes(target)) {
				if (hasGotAway(ally, target)) {
					turnTo(ally, { kind: "free", time: 0 });
					return;
				}
				action.aim = press(game, ally, target, seconds);
			}
			if (action.time < windup) return;
			let isAgain = action.isAgain === true;
			turnTo(ally, { kind: "strike", time: 0, aim: action.aim, isAgain, struck: new Set() });
			if (target !== null) ally.leapt.push(target);
			land(game, ally, action.aim);
			return;
		}
		case "strike":
			if (isLasting(ally)) {
				let going = { aim: action.aim, seconds, time: action.time };
				let letOut = () => shoot(game, ally, ally.form.shot!, action.aim);
				if (goThrough(game, ally, going, letOut)) return;
			} else {
				if (pounce !== undefined) pounceOn(game, ally, action, { pounce, seconds });
				if (action.time < strike || leapOn(game, ally) || goOn(game, ally)) return;
			}
			if (ally.action === action) settle(game, ally, action);
			return;
		case "rest":
			giveGround(game, ally, seconds);
			stepAside(game, ally, seconds);
			if (action.time >= rest) turnTo(ally, { kind: "free", time: 0 });
			return;
		case "stagger": {
			let fading = Math.max(0, 1 - action.time / 0.16) * seconds;
			move(
				game.room,
				ally,
				{ x: action.push.x * fading, y: action.push.y * fading },
				{ foe: true },
			);
			if (action.time >= ALLY_TIMES.stagger) turnTo(ally, { kind: "free", time: 0 });
		}
	}
}

/** Turns a dart toward its target by as much as it can in a step. */
function steer(game: Game, { owner, target, velocity, x, y }: Dart, seconds: number): void {
	if (target === null || !hasEffect(owner, "chase") || !game.room.foes.includes(target)) return;
	let to = directionTo({ x, y }, { x: target.x, y: target.y - 4 });
	let now = Math.atan2(velocity.y, velocity.x);
	let off = Math.atan2(to.y, to.x) - now;
	off = Math.atan2(Math.sin(off), Math.cos(off));
	let most = (owner.form.shot?.turns ?? 0) * seconds;
	let angle = now + Math.max(-most, Math.min(most, off));
	let speed = Math.hypot(velocity.x, velocity.y);
	velocity.x = Math.cos(angle) * speed;
	velocity.y = Math.sin(angle) * speed;
}

/** The foe a shot touches where it is, leaving out those it already went through. */
function touchedBy(game: Game, { owner, passed, x, y }: Dart): Foe | undefined {
	let radius = owner.form.shot?.radius ?? 0;
	return game.room.foes.find(
		(foe) =>
			!passed.has(foe) &&
			isFair(game, owner, foe) &&
			!isDodging(foe) &&
			Math.hypot(foe.x - x, foe.y - 4 - y) < radius,
	);
}

/** Lands a shot on a foe, and answers whether it got into it; a stun counts for the next ones. */
function pin(game: Game, { owner, velocity }: Dart, foe: Foe): boolean {
	let direction = directionTo({ x: 0, y: 0 }, velocity);
	if (reflects(foe, direction)) {
		game.emit("blocked", foe);
		return false;
	}
	let landed = hitFoe(game, owner, foe, { direction });
	if (landed && owner.stuns <= 0) owner.stuns = ALLY_EFFECTS.stunEvery;
	return landed;
}

/** Flies a shot for a step, through the foes it can, and answers whether it is still in the air. */
function fly(game: Game, dart: Dart, seconds: number): boolean {
	steer(game, dart, seconds);
	let { owner, velocity } = dart;
	dart.x += velocity.x * seconds;
	dart.y += velocity.y * seconds;
	dart.left -= Math.hypot(velocity.x, velocity.y) * seconds;
	let { x, y } = dart;
	let struck = touchedBy(game, dart);
	if (struck === undefined && dart.left > 0 && !isWall(game.room, x, y)) return true;
	let landed = struck !== undefined && pin(game, dart, struck);
	let burst = hasEffect(owner, "explode") ? owner.form.shot?.burst : undefined;
	game.emit("ally-dart", dart, { ally: owner.kind, radius: burst?.radius ?? 0 });
	if (landed && dart.through > 0) {
		dart.through--;
		dart.passed.add(struck!);
		return true;
	}
	if (burst !== undefined) {
		burstAround(game, owner, {
			x,
			y: y + 4,
			...burst,
			...(struck === undefined ? {} : { except: struck }),
		});
	}
	return false;
}

/**
 * Wears the allies down while they fight for a character who strikes nobody, so calling them is no way to
 * win on its own. The count waits until somebody has noticed the fight. A mission that asks for exactly that
 * leaves them whole.
 */
function wear(game: Game, seconds: number): void {
	let { allies, progress } = game;
	let fighters = allies.filter(({ target }) => target !== null && isAwake(target));
	if (fighters.length === 0) return;
	if (fighters.some(({ target }) => isLeftToAllies(progress.god, target!))) return;
	game.leftAlone += seconds;
	if (game.leftAlone < ALONE.grace) return;
	for (let ally of fighters) wither(game, ally, seconds / ALONE.lasts);
}

/** Advances every ally by a step, and what they threw. */
export function stepAllies(game: Game, seconds: number): void {
	wear(game, seconds);
	stepAnswers(game, seconds);
	for (let ally of game.allies) {
		if (ally.form.isTwin === true) ally.form = numbersFor(game.progress.gear, ally.kind);
		let known = knownSpell(game.progress.magic, ally.form.spell);
		ally.level = Math.max(ally.level, known?.level ?? 1);
		ally.safe = Math.max(0, ally.safe - seconds);
		ally.stuns = Math.max(0, ally.stuns - seconds);
		ally.covers = Math.max(0, ally.covers - seconds);
		ally.sinceHit += seconds;
		ally.sinceSent += seconds;
		heed(game, ally);
		ally.action.time += seconds;
		stepAction(game, ally, seconds);
		stepPresence(game, ally, seconds);
		if (ally.action.kind !== "rise") ally.left -= seconds;
		if (ally.left <= 0) wither(game, ally, 1);
		let isOnItsWay = ally.action.kind === "free" && ally.target !== null;
		let { isRooted, isStill } = ally.form;
		let isStanding = ally.action.kind === "rise" || isRooted === true || isStill === true;
		if (!isStanding && !isOnItsWay) separate(game, ally);
	}
	game.darts = game.darts.filter((dart) => fly(game, dart, seconds));
}
