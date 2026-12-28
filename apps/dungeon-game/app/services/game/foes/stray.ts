/**
 * Has the blows of a deceived foe land on the others: the ones meant for a decoy, and all of those of a
 * confused one. What they do counts as the character's, like what an ally does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Cast } from "../magic/field";
import type { Foe, Vector } from "../types";

import { ALLY_EARNS } from "../allies/balance";
import { isAlly, powerOfAlly, quarryOf } from "../allies/state";
import { isLeftToHero } from "../growth/missions";
import { CONFUSION } from "../magic/branches/illusion/balance";
import { SPELLBOOK } from "../magic/spells";
import { hurt } from "../strikes";
import { isInSight } from "../world/geometry";

import type { Stray } from "./mind";

import { isBoss } from "./bosses";
import { isLone } from "./guardian";
import { mindOf } from "./mind";
import { isBeaten, isUnseen } from "./state";

/** How far from a decoy a blow that goes through it still reaches another foe, in units. */
const STRAYS = 30;

/** Whom each attack has already reached by mistake, by the action, the mark or the arrow it is. */
const REACHED = new WeakMap<object, Set<Foe>>();

/** Whether a foe is one that only hesitates: a boss, one that fights alone, or a rival. */
export function isGreat({ rival, species }: Foe): boolean {
	return isBoss(species) || isLone(species) || rival !== undefined;
}

/** Whether a great foe can stop now: while it comes, prepares a blow or shakes off a light hit. */
function canHesitate({ action }: Foe): boolean {
	if (action.kind === "stagger") return action.length - action.time < CONFUSION.hesitates;
	return action.kind === "hunt" || action.kind === "windup";
}

/**
 * Has a great foe stop for a moment, whatever it was about to do, and then hold firm for long enough to fight
 * in between.
 */
export function hesitate(foe: Foe): void {
	let mind = mindOf(foe);
	if (mind.firm > 0 || mind.turning || !canHesitate(foe)) return;
	mind.firm = CONFUSION.steady;
	mind.marks = mind.marks.filter((mark) => !mark.tied);
	foe.action = { kind: "rest", time: 0, length: CONFUSION.hesitates };
}

/** Turns a foe against the others for a while. A great one only hesitates. */
export function confuse(foe: Foe, { effects, lasts = 1, power, spell }: Cast): void {
	if (isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) return;
	let mind = mindOf(foe);
	if (isGreat(foe)) {
		hesitate(foe);
		return;
	}
	let left = CONFUSION.time * (effects.has("endure") ? CONFUSION.endures : 1) * lasts;
	let blows = { power, bite: SPELLBOOK[spell].numbers.bite, spell };
	mind.confused = { left, at: null, blows, dizzy: effects.has("stun") ? CONFUSION.dizzy : 0 };
}

/** Runs the confusion of a foe out, which may leave it stunned as it comes round. */
export function comeRound(foe: Foe, seconds: number): void {
	let mind = mindOf(foe);
	mind.firm = Math.max(0, mind.firm - seconds);
	if (mind.confused === null) return;
	mind.confused.left -= seconds;
	if (mind.confused.left > 0) return;
	let { dizzy } = mind.confused;
	mind.confused = null;
	if (dizzy === 0 || isBeaten(foe)) return;
	foe.action = { kind: "stagger", time: 0, length: dizzy, push: { x: 0, y: 0 } };
}

/** Chooses whom a confused foe goes for: the nearest of the others in sight, or nobody. */
export function pickRival({ room }: Game, foe: Foe): void {
	let mind = mindOf(foe);
	let { confused } = mind;
	if (confused === null) return;
	let isThere = confused.at !== null && room.foes.includes(confused.at) && !isUnseen(confused.at);
	if (!isThere) confused.at = null;
	if (!isThere || foe.action.kind === "hunt") {
		let least: number = CONFUSION.sees;
		for (let other of room.foes) {
			if (other === foe || isBeaten(other) || isUnseen(other)) continue;
			let far = Math.hypot(other.x - foe.x, other.y - foe.y);
			if (far >= least || !isInSight(room, foe, other)) continue;
			[confused.at, least] = [other, far];
		}
	}
	if (confused.at === null) mind.lost = Math.max(mind.lost, CONFUSION.stays.plain);
}

/** What a foe's blows do to the others right now, or null while it knows whom it fights. */
export function strayOf(game: Game, foe: Foe): Stray | null {
	let { confused } = mindOf(foe);
	if (confused !== null) return confused.blows;
	let quarry = quarryOf(game, foe);
	if (!isAlly(quarry) || quarry.mate !== null) return null;
	let { isStill, spell } = quarry.form;
	if (isStill !== true) return null;
	return { power: powerOfAlly(game, quarry), bite: SPELLBOOK[spell].numbers.bite, spell };
}

/** Lands a blow gone astray on a foe, and teaches the character what a hit of an ally does. */
export function land(game: Game, foe: Foe, { bite, power, spell }: Stray, direction: Vector): void {
	if (hurt(game, foe, { power, direction }, 0, { bite, harm: "ally", spell })) {
		game.train("magic", ALLY_EARNS, foe);
	}
}

/** Whether a blow gone astray can land on a foe: one in the open that no mission leaves to the character. */
export function canStray(game: Game, foe: Foe): boolean {
	return !isBeaten(foe) && !isUnseen(foe) && !isLeftToHero(game, foe);
}

/**
 * Lands an attack of a deceived foe on every other one it covers, once each for all it lasts, which `during`
 * tells apart. One that goes through a decoy reaches whoever stands beside it as well. The attack of any other foe passes by its friends.
 */
export function strayBlow(
	game: Game,
	foe: Foe,
	during: object,
	{ covers, way }: { covers: (one: Vector) => boolean; way: (one: Vector) => Vector },
): void {
	let stray = strayOf(game, foe);
	if (stray === null) return;
	let quarry = quarryOf(game, foe);
	let isThrough = isAlly(quarry) && covers(quarry);
	let isHit = (one: Foe) =>
		covers(one) || (isThrough && Math.hypot(one.x - quarry.x, one.y - quarry.y) < STRAYS);
	let reached = REACHED.get(during) ?? new Set<Foe>();
	REACHED.set(during, reached);
	for (let other of game.room.foes.slice()) {
		if (other === foe || reached.has(other) || !canStray(game, other) || !isHit(other)) continue;
		reached.add(other);
		land(game, other, stray, way(other));
	}
}
