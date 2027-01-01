/**
 * A ring that runs over the floor from a point and hurts only at its edge as it passes, once each. The trunk of an
 * ogre and the howl of Cerberus leave one behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";
import type { HitEffects } from "../weapons/effects";

import { sweepAllies } from "../allies/hits";
import { directionTo } from "../combat";
import { isInSight } from "../floor";

import type { Mark, MarkKind } from "./mind";

import { SPELL_MARKS, strike } from "./marks";
import { mindOf } from "./mind";
import { powerOf } from "./state";
import { strayBlow } from "./stray";

/** How thick the edge that hurts is to each side, in pixels. */
const THICK = 5;

/** A ring: how far it runs, the seconds it takes, the share of the power of its foe it lands with, and what it leaves. */
export interface Ring {
	radius: number;
	time: number;
	power: number;
	kind: MarkKind;
	effects?: HitEffects;
}

/** Whom each ring has already reached, for as long as it runs. */
const REACHED = new WeakMap<Mark, Set<object>>();

/** The place each foe is about to land its slam on, from which its ring starts. */
const AIMED = new WeakMap<Foe, Mark>();

/** Lets a ring go from a point of the floor. */
export function letRing(foe: Foe, { x, y }: Vector, { effects, kind, power, radius, time }: Ring) {
	let mark: Mark = {
		kind,
		x,
		y,
		radius,
		time: 0,
		lands: time,
		lasts: 0,
		power: powerOf(foe) * power,
		effects: effects ?? null,
		tied: false,
		follows: false,
		isRing: true,
	};
	REACHED.set(mark, new Set());
	mindOf(foe).marks.push(mark);
}

/** Hurts whoever the edge of a ring is over, unless a wall is in between. */
function spread(game: Game, foe: Foe, mark: Mark): void {
	let reached = REACHED.get(mark)!;
	let edge = mark.radius * Math.min(1, mark.time / mark.lands);
	let covers = (one: Vector) => {
		if (reached.has(one)) return false;
		let far = Math.hypot(one.x - mark.x, one.y - mark.y);
		return Math.abs(far - edge) <= THICK && isInSight(game.room, mark, one);
	};
	let { hero } = game;
	strayBlow(game, foe, mark, { covers, way: (one) => directionTo(mark, one) });
	sweepAllies(
		game,
		covers,
		(ally) => {
			reached.add(ally);
			return { power: mark.power, direction: directionTo(mark, ally) };
		},
		foe,
	);
	if (!covers(hero)) return;
	let hit = {
		power: mark.power,
		direction: directionTo(mark, hero),
		effects: mark.effects,
		isSpell: SPELL_MARKS.has(mark.kind),
	};
	if (strike(game, foe, hit)) reached.add(hero);
}

/**
 * Runs the rings of a foe, and lets a new one go from where its slam has just landed. It goes in the step of the foe,
 * before its marks count the same time.
 */
export function stepRings(
	game: Game,
	foe: Foe,
	seconds: number,
	{ after, ring }: { after: string; ring: Ring },
): void {
	let { action } = foe;
	let mind = mindOf(foe);
	let aimed = AIMED.get(foe);
	if (action.kind === "windup" && action.move === after) {
		let mark = mind.marks.find(({ tied }) => tied);
		if (mark !== undefined) AIMED.set(foe, mark);
	} else if (aimed !== undefined) {
		AIMED.delete(foe);
		if (action.kind === "rest") letRing(foe, aimed, ring);
	}
	for (let mark of mind.marks) if (REACHED.has(mark)) spread(game, foe, mark);
	mind.marks = mind.marks.filter((mark) => !REACHED.has(mark) || mark.time + seconds < mark.lands);
}
