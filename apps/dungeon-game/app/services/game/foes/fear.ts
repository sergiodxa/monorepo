/**
 * Has a frightened foe run from the character without attacking for a few seconds, always inside its room.
 * The fear ends by itself, so whoever it takes hold of comes back to the fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../combat";
import type { Game } from "../engine";
import type { Cast } from "../magic/field";
import type { Foe } from "../types";

import { directionTo, facingOf } from "../combat";
import { TERROR } from "../magic/branches/war/balance";
import { joinEffects } from "../weapons/effects";

import { flee } from "./manners";
import { mindOf } from "./mind";
import { isBeaten, isUnseen } from "./state";
import { hesitate, isGreat } from "./stray";

/** Whether a foe is running from the character right now. */
export function isAfraid(foe: Foe): boolean {
	return (foe.mind?.afraid ?? null) !== null;
}

/** Has a foe forget its fight for some seconds, or a great one stop for a moment. */
export function scare(foe: Foe, { effects, lasts = 1 }: Pick<Cast, "effects" | "lasts">): void {
	if (isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) return;
	if (isGreat(foe)) {
		hesitate(foe);
		return;
	}
	let left = (effects.has("endure") ? TERROR.longer : TERROR.time) * lasts;
	mindOf(foe).afraid = { left, isBare: effects.has("pierce"), spreads: effects.has("bounce") };
}

/** Passes the fear of a foe on to those it runs by, each for less time than it has left. */
function spread({ room }: Game, foe: Foe): void {
	let afraid = mindOf(foe).afraid;
	if (afraid === null || !afraid.spreads) return;
	for (let other of room.foes) {
		if (other === foe || isAfraid(other) || isGreat(other)) continue;
		if (isBeaten(other) || isUnseen(other) || other.isDummy === true) continue;
		if (Math.hypot(other.x - foe.x, other.y - foe.y) > TERROR.near) continue;
		mindOf(other).afraid = { ...afraid, left: afraid.left * TERROR.passes, spreads: false };
	}
}

/** Runs the fear of a foe out. */
export function calm(foe: Foe, seconds: number): void {
	let mind = mindOf(foe);
	if (mind.afraid === null) return;
	mind.afraid.left -= seconds;
	if (mind.afraid.left <= 0) mind.afraid = null;
}

/**
 * Has a frightened foe run for a step in place of whatever it was about to do, and answers whether it did.
 * What it had already let go ends first, and one fixed to the floor only trembles.
 */
export function runAway(game: Game, foe: Foe, seconds: number): boolean {
	if (!isAfraid(foe) || isUnseen(foe)) return false;
	let mind = mindOf(foe);
	spread(game, foe);
	if (!["hunt", "idle", "rest", "windup"].includes(foe.action.kind)) return false;
	if (foe.action.kind !== "hunt") {
		foe.action = { kind: "hunt", time: 0 };
		mind.marks = mind.marks.filter((mark) => !mark.tied);
	}
	mind.guarding = false;
	let toHero = directionTo(foe, game.hero);
	let isFar = Math.hypot(game.hero.x - foe.x, game.hero.y - foe.y) >= TERROR.far;
	foe.facing = facingOf({ x: -toHero.x, y: -toHero.y });
	if (!isFar) flee(game, foe, toHero, seconds);
	return true;
}

/** A hit as it lands on a foe: one that runs with its guard down leaves part of its armor open. */
export function unguarded(foe: Foe, hit: Hit): Hit {
	if (foe.mind?.afraid?.isBare !== true) return hit;
	return { ...hit, effects: joinEffects(hit.effects, { pierce: TERROR.pierce }) };
}
