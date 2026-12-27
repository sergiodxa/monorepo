/**
 * What the Rivers of Lava does step by step: the jets of its cracks, the slime the Magma Snail burns the floor
 * with, and how the Lava Snake lives in the lava.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { quarryOf } from "../../allies/state";
import { directionTo, facingOf } from "../../combat";
import { isInSight, isWall } from "../../floor";
import { markPath } from "../../foes/marks";
import { mindOf } from "../../foes/mind";
import { begin } from "../../foes/perform";
import { isCrowded, isLost, moveOf } from "../../foes/state";
import { move as shift, wayTo } from "../../movement";
import { isVeiled } from "../../veil";
import { strikeWithDetail } from "../detail";

import type { Cracks } from "./jets";

import { crackAt, JET } from "./jets";
import { LAVA } from "./lava-snake";
import { SLIME } from "./magma-snail";
import { isInLava, nearestLava, poolsOf } from "./pools";

/** Whom each jet has already burned, by its cracks and its number, for as long as it lasts. */
const BURNED = new WeakMap<Cracks, Map<number, { pass: number; struck: Set<object> }>>();

/** How far each snail had walked when it last left something behind. */
const SLIMED = new WeakMap<Foe, number>();

/** Everyone a jet has already burned on this pass. */
function burnedBy(cracks: Cracks, index: number, pass: number): Set<object> {
	let jets = BURNED.get(cracks) ?? new Map<number, { pass: number; struck: Set<object> }>();
	BURNED.set(cracks, jets);
	let jet = jets.get(index);
	if (jet?.pass === pass) return jet.struck;
	let struck = new Set<object>();
	jets.set(index, { pass, struck });
	return struck;
}

/** Goes under the lava, where nothing reaches it. */
function submerge(game: Game, foe: Foe): void {
	let mind = mindOf(foe);
	if (mind.hidden) return;
	mind.hidden = true;
	game.emit("hid", foe);
}

/** Waits in the lava nearest to where it was put, apart from the others, until somebody comes near. */
function wait(game: Game, foe: Foe): void {
	let { hero, room } = game;
	if (!isInLava(room, foe)) {
		let others = room.foes.filter(({ species }) => species === foe.species);
		let place = nearestLava(
			room,
			foe,
			others.filter((other) => other !== foe && isInLava(room, other)),
		);
		Object.assign(foe, place);
	}
	let distance = Math.hypot(hero.x - foe.x, hero.y - foe.y);
	let isNoticed = distance < (isInSight(room, foe, hero) ? LAVA.sight : LAVA.hears);
	if (!isNoticed || isVeiled(hero) || isLost(foe)) return;
	foe.action = { kind: "hunt", time: 0 };
	game.alert();
}

/**
 * Swims toward whoever it goes for without leaving the lava, and comes up to spit or to leap at them. One that has
 * found no way to them for a while goes through the floor.
 */
function swim(game: Game, foe: Foe, seconds: number): void {
	let { room } = game;
	let quarry = quarryOf(game, foe);
	let way = directionTo(foe, quarry);
	let distance = Math.hypot(quarry.x - foe.x, quarry.y - foe.y);
	foe.facing = facingOf(way);
	for (let by of [
		{ x: way.x, y: 0 },
		{ x: 0, y: way.y },
	]) {
		let next = { x: foe.x + by.x * LAVA.swim * seconds, y: foe.y + by.y * LAVA.swim * seconds };
		if (distance > LAVA.near && isInLava(room, next)) Object.assign(foe, next);
	}
	let lunge = moveOf(game, foe, "lava-lunge");
	let move = distance <= lunge.range.to ? lunge : moveOf(game, foe, "lava-spit");
	let isBlind = distance > move.range.to || !isInSight(room, foe, quarry);
	if (isBlind && foe.action.time > LAVA.patience) move = moveOf(game, foe, "lava-surge");
	let isReady = foe.action.time >= LAVA.under + (foe.id % 3) * 0.3 && foe.stamina >= move.cost;
	if (!isReady || isCrowded(game, foe) || (isBlind && move.id !== "lava-surge")) return;
	mindOf(foe).hidden = false;
	begin(game, foe, move);
	game.emit("emerged", foe);
}

/** Crawls back to the lava over the floor, where anybody can reach it. */
function crawl(game: Game, foe: Foe, seconds: number): void {
	let { room } = game;
	let bank = nearestLava(room, foe)!;
	let isClose = Math.hypot(bank.x - foe.x, bank.y - foe.y) < LAVA.bank;
	let way = isClose ? directionTo(foe, bank) : wayTo(room, foe, bank);
	let far = LAVA.crawl * seconds;
	let next = { x: foe.x + way.x * far, y: foe.y + way.y * far };
	if (isWall(room, next.x, next.y)) shift(room, foe, { x: way.x * far, y: way.y * far });
	else Object.assign(foe, next);
	foe.walked += far;
	foe.facing = facingOf(way);
}

/** Whether a wall stops a body going from one place to another; one it already rests against lets it go. */
function isStopped(room: Game["room"], from: Vector, to: Vector): boolean {
	return [-5, 5].some((side) =>
		[0, -6].some(
			(up) => isWall(room, to.x + side, to.y + up) && !isWall(room, from.x + side, from.y + up),
		),
	);
}

/**
 * Carries it through the air toward where it aimed, over the lava and out of it, up to its prey. It slides along
 * the walls, so one that came up beside a pillar still leaves the lava.
 */
function leap(game: Game, foe: Foe, seconds: number): void {
	let { action } = foe;
	if (action.kind !== "act" || action.move !== "lava-lunge") return;
	let quarry = quarryOf(game, foe);
	if (Math.hypot(quarry.x - foe.x, quarry.y - foe.y) <= LAVA.near) return;
	let far = LAVA.leap * seconds;
	let by = { x: action.aim.x * far, y: action.aim.y * far };
	let ways = [by, { x: by.x, y: 0 }, { x: 0, y: by.y }];
	let next = ways
		.map(({ x, y }) => ({ x: foe.x + x, y: foe.y + y }))
		.find((place) => !isStopped(game.room, foe, place));
	if (next) Object.assign(foe, next);
}

/** What the style does. */
export const RIVERS_CRAFT: StyleCraft<Cracks> = {
	/** Spits each jet at its moment, which burns everybody over its crack once. */
	step(game, { laid, to }) {
		for (let [index, at] of laid.at.entries()) {
			let crack = crackAt(laid, index, to);
			if (crack.kind !== "spitting") continue;
			let struck = burnedBy(laid, index, crack.pass);
			let reached = strikeWithDetail(
				game,
				{
					damage: "fire",
					direction: { x: 0, y: 0 },
					power: JET.power,
					effects: { burn: JET.burn },
				},
				(one) => !struck.has(one) && Math.hypot(one.x - at.x, one.y - at.y) <= JET.radius,
			);
			for (let one of reached) struck.add(one);
		}
	},
	monsters: {
		"magma-snail": {
			/** Leaves the floor burning behind it as it goes. */
			step(_game, foe) {
				let last = SLIMED.get(foe) ?? foe.walked;
				if (!SLIMED.has(foe)) SLIMED.set(foe, last);
				if (foe.action.kind !== "hunt" || foe.walked - last < SLIME.apart) return false;
				SLIMED.set(foe, foe.walked);
				let { burn, lands, lasts, power, radius } = SLIME;
				markPath(foe, { kind: "fire", radius, lands, lasts, power, effects: { burn } });
				return false;
			},
		},
		"lava-snake": {
			/** Lives in the lava of a room that has some; anywhere else it goes through the cracks of the floor. */
			step(game, foe, seconds) {
				leap(game, foe, seconds);
				let { action } = foe;
				if (poolsOf(game.room).length === 0) return false;
				if (action.kind === "idle") {
					if (mindOf(foe).hidden) wait(game, foe);
					return mindOf(foe).hidden;
				}
				if (action.kind !== "hunt" || (isLost(foe) && !mindOf(foe).hidden)) return false;
				if (!isInLava(game.room, foe)) crawl(game, foe, seconds);
				else {
					submerge(game, foe);
					if (!isLost(foe)) swim(game, foe, seconds);
				}
				return true;
			},
			/** Nothing reaches it under the lava. */
			take(game, foe, hit) {
				return mindOf(foe).hidden && isInLava(game.room, foe) ? null : hit;
			},
		},
	},
};
