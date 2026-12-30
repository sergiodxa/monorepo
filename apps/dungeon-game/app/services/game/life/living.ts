/**
 * What a foe does by itself until it knows the character is there: it sleeps, it is busy, or it hunts another one. Nothing
 * of it is the character's, so what falls in a hunt leaves no experience, no crystals and no loot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { directionTo, facingOf } from "../combat";
import { mindOf } from "../foes/mind";
import { statsOf } from "../foes/state";
import { move, wayTo } from "../movement";
import { isInSight } from "../world/geometry";

import type { Busy, Hunt } from "./state";

import { HUNT } from "./balance";

/** One side of a hunt, by its role. */
type Side<Role extends Hunt["role"]> = Extract<Hunt, { role: Role }>;

/** The turns a runner tries when what is before it is closed, from the way it wanted to the way back. */
const TURNS = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6] as const;

/** From how near the character counts for one that runs, which would not go through them. */
const SHUNS = 80;

/** What a foe is busy with, or null for one that stands, hunts or has noticed the character. */
export function busyOf({ action, mind }: Pick<Foe, "action" | "mind">): Busy | null {
	return action.kind === "idle" ? (mind?.busy ?? null) : null;
}

/** The side a foe has in a hunt, or null once it has noticed the character. */
export function huntOf({ action, mind }: Pick<Foe, "action" | "mind">): Hunt | null {
	return action.kind === "idle" ? (mind?.hunt ?? null) : null;
}

/** Whether a foe sleeps or is at rest, so it only hears the character. */
export function isAsleep(foe: Foe): boolean {
	let doing = busyOf(foe)?.doing;
	return doing === "asleep" || doing === "idling";
}

/** The share of its sight a foe has left for the character: none asleep, and little in the middle of a hunt. */
export function heedOf(foe: Foe): number {
	if (isAsleep(foe)) return 0;
	return huntOf(foe) === null ? 1 : HUNT.heeds;
}

/** Moves a foe some way, counting its steps, and answers whether it met something solid. */
function go(game: Game, foe: Foe, way: Vector, far: number): boolean {
	foe.walked += far;
	return move(game.room, foe, { x: way.x * far, y: way.y * far }, { foe: true });
}

/** The speed a foe runs at in a hunt; one fixed to the floor has none. */
function paceOf(foe: Foe, share: number): number {
	let { speed } = statsOf(foe.species);
	return speed === 0 ? 0 : Math.max(HUNT.least, speed * share);
}

/** Runs from somewhere, along whatever closes the way, and never into the character. */
function run(game: Game, foe: Foe, hunter: Foe, seconds: number): void {
	let { hero } = game;
	let away = directionTo(hunter, foe);
	let far = Math.hypot(hero.x - foe.x, hero.y - foe.y);
	if (far < SHUNS) {
		let off = directionTo(hero, foe);
		away = directionTo({ x: 0, y: 0 }, { x: away.x + off.x * 0.6, y: away.y + off.y * 0.6 });
	}
	let pace = paceOf(foe, HUNT.flees) * seconds;
	let ahead = 14;
	let best: { way: Vector; far: number } | null = null;
	for (let turn of TURNS) {
		let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
		let way = { x: away.x * cos - away.y * sin, y: away.x * sin + away.y * cos };
		let probe = { x: foe.x, y: foe.y };
		move(game.room, probe, { x: way.x * ahead, y: way.y * ahead }, { foe: true });
		let gone = Math.hypot(probe.x - foe.x, probe.y - foe.y);
		if (best === null || gone > best.far + 2) best = { way, far: gone };
	}
	foe.facing = facingOf(best!.way);
	go(game, foe, best!.way, pace);
}

/** Has the food run from its hunter, and come back at it once it is far, since it will not let it go. */
function stepFood(game: Game, foe: Foe, hunt: Side<"food">, seconds: number): void {
	let { hunter } = hunt;
	if (!game.room.foes.includes(hunter)) {
		mindOf(foe).hunt = null;
		return;
	}
	if (hunt.thrown > 0) {
		hunt.thrown -= seconds;
		move(
			game.room,
			foe,
			{ x: hunt.way.x * HUNT.thrown.speed * seconds, y: hunt.way.y * HUNT.thrown.speed * seconds },
			{ foe: true },
		);
		return;
	}
	let { from, least, more, tires } = HUNT.apart;
	hunt.tired += seconds;
	let apart = Math.max(least, from - hunt.tired * tires);
	let far = Math.hypot(hunter.x - foe.x, hunter.y - foe.y);
	if (far < apart) return run(game, foe, hunter, seconds);
	let way = far > apart + more ? wayTo(game.room, foe, hunter) : directionTo(foe, hunter);
	foe.facing = facingOf(way);
	if (far > apart + more) go(game, foe, way, paceOf(foe, HUNT.flees) * seconds);
}

/** The nearest food a hunter still has in the room, or null once there is none. */
function nextFood(game: Game, foe: Foe, { food }: Side<"hunter">): Foe | null {
	let left = food.filter((one) => game.room.foes.includes(one));
	let farTo = (one: Foe) => Math.hypot(one.x - foe.x, one.y - foe.y);
	return left.sort((one, other) => farTo(one) - farTo(other))[0] ?? null;
}

/** Leaves the winner over its meal, out of breath and with its armor worn. */
function sitDown(foe: Foe): void {
	let mind = mindOf(foe);
	mind.hunt = null;
	mind.busy = { doing: "eating", time: 0, at: { x: foe.x, y: foe.y + 7 }, isWinded: true };
	foe.facing = "down";
	foe.stamina = HUNT.winded;
}

/** Ends a hunt nobody wins, with everybody back to waiting. */
function giveUp(foe: Foe, { food }: Side<"hunter">): void {
	mindOf(foe).hunt = null;
	for (let one of food) mindOf(one).hunt = null;
}

/** Lands a bite: the food is thrown back and strikes in turn, or it is gone. */
function bite(game: Game, foe: Foe, prey: Foe, way: Vector): void {
	let hunt = huntOf(prey);
	if (hunt?.role !== "food") return;
	hunt.left--;
	game.emit("mauled", prey);
	if (hunt.left <= 0) {
		prey.life = 0;
		game.room.foes = game.room.foes.filter((one) => one !== prey);
		game.emit("eaten", prey);
		return;
	}
	hunt.thrown = HUNT.thrown.time;
	hunt.way = way;
	foe.armor.condition = Math.max(HUNT.armor, foe.armor.condition - HUNT.wears);
}

/** Moves a hunter on to its next step. */
function turnTo(hunt: Side<"hunter">, step: Side<"hunter">["step"]): void {
	hunt.step = step;
	hunt.time = 0;
	hunt.hasLanded = false;
}

/** Whether a leap reaches its food now: by passing over it, or from its place for one that never leaves it. */
function isLanding(foe: Foe, prey: Foe, { total }: Side<"hunter">): boolean {
	let far = Math.hypot(prey.x - foe.x, prey.y - foe.y);
	if (statsOf(foe.species).speed === 0) return far < HUNT.reach.still + 8;
	return far < HUNT.touch || total > HUNT.sure;
}

/** Has a hunter go after its food, leap at it and rest, until there is none left. */
function stepHunter(game: Game, foe: Foe, hunt: Side<"hunter">, seconds: number): void {
	hunt.time += seconds;
	hunt.total += seconds;
	let prey = nextFood(game, foe, hunt);
	if (prey === null) return sitDown(foe);
	if (hunt.total > HUNT.ends) return giveUp(foe, hunt);
	let isStill = statsOf(foe.species).speed === 0;
	let far = Math.hypot(prey.x - foe.x, prey.y - foe.y);
	let toPrey = directionTo(foe, prey);
	switch (hunt.step) {
		case "chase": {
			let reach = isStill ? HUNT.reach.still : HUNT.reach.leaps;
			if (far < reach && isInSight(game.room, foe, prey)) {
				hunt.way = toPrey;
				foe.facing = facingOf(toPrey);
				return turnTo(hunt, "signal");
			}
			let way = wayTo(game.room, foe, prey);
			foe.facing = facingOf(way);
			if (!isStill) go(game, foe, way, paceOf(foe, HUNT.chases) * seconds);
			break;
		}
		case "signal":
			hunt.way = toPrey;
			foe.facing = facingOf(toPrey);
			if (hunt.time >= HUNT.signal) turnTo(hunt, "leap");
			break;
		case "leap":
			if (!isStill) go(game, foe, hunt.way, HUNT.leap.speed * seconds);
			if (!hunt.hasLanded && isLanding(foe, prey, hunt)) {
				hunt.hasLanded = true;
				bite(game, foe, prey, hunt.way);
			}
			if (hunt.time >= HUNT.leap.time) turnTo(hunt, "rest");
			break;
		case "rest":
			if (hunt.time >= HUNT.rests) turnTo(hunt, "chase");
	}
}

/** Has a foe that has noticed nobody go on with what it was doing for a step. */
export function live(game: Game, foe: Foe, seconds: number): void {
	let { busy, hunt } = mindOf(foe);
	if (hunt?.role === "hunter") return stepHunter(game, foe, hunt, seconds);
	if (hunt?.role === "food") return stepFood(game, foe, hunt, seconds);
	if (busy === null) return;
	busy.time += seconds;
	if (busy.isWinded !== true) return;
	foe.stamina = Math.min(foe.stamina, HUNT.winded);
	if (busy.time > HUNT.meal) mindOf(foe).busy = null;
}
