/**
 * What the Frozen Crypt does step by step: the ice of its knights cracks under a hammer or fire, and the scream of
 * its banshees grows around them until something cuts it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../combat";
import type { Game } from "../../engine";
import type { SweepMove } from "../../foes/moves";
import type { Foe, FoeAction, Vector } from "../../types";
import type { MonsterCraft, StyleCraft } from "../craft";

import { sweepAllies } from "../../allies/hits";
import { directionTo } from "../../combat";
import { isInSight } from "../../floor";
import { strike } from "../../foes/marks";
import { mindOf } from "../../foes/mind";
import { companyOf, hasShield, isAwake, moveOf, powerOf } from "../../foes/state";
import { strayBlow } from "../../foes/stray";

import type { Patches } from "./patches";

import { SCREAM } from "./banshee";
import { CRACKS } from "./frozen-knight";

/** Whether a hit is one of those that crack ice. */
function cracksIce({ damage }: Hit): boolean {
	return CRACKS.by.some((type) => type === damage);
}

/** The knight: what cracks ice wears his shell down and catches him open while he waits for a blow. */
const knight: MonsterCraft = {
	take(game, foe, hit) {
		if (!cracksIce(hit)) return hit;
		let isWaiting = foe.action.kind === "act" && foe.action.move === "cold-guard";
		let push = { x: 0, y: 0 };
		if (isWaiting) foe.action = { kind: "stagger", time: 0, length: CRACKS.open, push };
		if (!hasShield(foe)) return hit;
		foe.shield = Math.max(0, foe.shield! - CRACKS.share);
		if (foe.shield > 0) return hit;
		foe.action = { kind: "stagger", time: 0, length: CRACKS.open, push };
		game.emit("shattered", foe);
		return null;
	},
};

/** How far the ring of a scream has grown. */
export function ringOf(
	{ reach }: SweepMove,
	{ length, time }: { length: number; time: number },
): number {
	return reach * Math.min(1, time / length);
}

/** Wakes whoever the ring passes over, brings out whoever waits hidden, and lends its fury to the others. */
function rouse(game: Game, foe: Foe, isUnder: (one: Vector) => boolean): void {
	for (let other of game.room.foes) {
		if (other === foe || !isUnder(other)) continue;
		if (!isAwake(other) || mindOf(other).hidden) {
			mindOf(other).hidden = false;
			other.action = { kind: "hunt", time: 0 };
		}
	}
	for (let other of companyOf(game, foe)) if (isUnder(other)) mindOf(other).roused = SCREAM.rouses;
}

/** Carries the ring of a scream over the room: it hurts the character once, unless a wall is in between. */
function scream(game: Game, foe: Foe, action: FoeAction & { kind: "act" }): void {
	let move = moveOf(game, foe, action.move) as SweepMove;
	let mind = mindOf(foe);
	let ring = ringOf(move, action);
	let isUnder = (one: Vector) => {
		let far = Math.hypot(one.x - foe.x, one.y - foe.y);
		return Math.abs(far - ring) <= SCREAM.thick && isInSight(game.room, foe, one);
	};
	let { hero } = game;
	let power = powerOf(foe, move);
	rouse(game, foe, isUnder);
	strayBlow(game, foe, action, { covers: isUnder, way: (one) => directionTo(foe, one) });
	sweepAllies(game, isUnder, (ally) => ({ power, direction: directionTo(foe, ally) }), foe);
	if (mind.struck === 0 && isUnder(hero)) {
		let hit = { power, direction: directionTo(foe, hero), effects: move.effects ?? null };
		if (strike(game, foe, hit)) mind.struck = 1;
	}
	if (foe.action !== action || action.time < action.length) return;
	mind.marks = mind.marks.filter(({ tied }) => !tied);
	foe.action = { kind: "rest", time: 0, length: move.rest };
}

/** The banshee: her scream is a ring, shown as far as it will reach, which goes with whatever stops her. */
const banshee: MonsterCraft = {
	step(game, foe) {
		let { action } = foe;
		if (action.kind !== "act" || action.move !== "banshee-scream") return false;
		let mind = mindOf(foe);
		if (!mind.marks.some(({ tied }) => tied)) {
			let { reach } = moveOf(game, foe, action.move) as SweepMove;
			mind.marks.push({
				kind: "shock",
				x: foe.x,
				y: foe.y,
				radius: reach,
				time: action.time,
				lands: action.length + 0.02,
				lasts: 0,
				power: 0,
				effects: null,
				tied: true,
				follows: false,
				isRing: true,
			});
		}
		scream(game, foe, action);
		return true;
	},
};

/** What the style does. */
export const CRYPT_CRAFT: StyleCraft<Patches> = {
	monsters: { "frozen-knight": knight, banshee },
};
