/**
 * What each hand of the character holds and does: the weapon a button strikes with, how hard it hits
 * after gear, training and the combo, and what either hand can put between an attack and a wound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Guard, Hit } from "../combat";
import type { Game } from "../engine";
import type { Attributes } from "../progress";
import type { Gear, Hand, HeroAction, WeaponItem } from "../types";

import { COMBO, PAIR, PAIR_PARRY, PARRY, WEAPONS } from "../balance";
import {
	bladeOf,
	guardOf,
	otherHand,
	shieldHand,
	twoHanderOf,
	usableIn,
	weaponIn,
	weaponsOf,
} from "../gear";
import { worthOf } from "../growth/layers";
import { powerOf, skillWith } from "../items";
import { BACK_SHIELD } from "../mounts/balance";
import { riddenBy } from "../mounts/riding";

import type { Blow, Fighting } from "./moves";

import { isShooting, MOVES, SHOTS } from "./moves";

/** What a hand strikes with. */
export interface Held {
	weapon: Fighting;
	/** The piece itself, or null for a bare fist. */
	item: WeaponItem | null;
	/** The hand it is kept in, whose chain it goes on with: the right one for what fills both. */
	kept: Hand;
	/** Whether this hand gives the heavy hits of what fills both. */
	isHeavy: boolean;
}

/**
 * What a hand strikes with: its own weapon, the one that fills both, or a fist when neither hand has a
 * weapon. Null for a hand with a shield, an empty one beside a weapon for one hand, or the one that
 * raises the guard of Gleipnir.
 */
export function heldIn(gear: Gear, hand: Hand): Held | null {
	let isLeft = hand === "left";
	let both = twoHanderOf(gear);
	if (isLeft && both?.unique === "gleipnir") return null;
	if (both !== null) return { weapon: both.weapon, item: both, kept: "right", isHeavy: isLeft };
	let own = usableIn(gear, hand);
	if (own?.type === "weapon") return { weapon: own.weapon, item: own, kept: hand, isHeavy: false };
	let other = usableIn(gear, otherHand(hand));
	if (own !== null || other?.type === "weapon") return null;
	if (other !== null) return { weapon: "fists", item: null, kept: hand, isHeavy: false };
	return { weapon: "fists", item: null, kept: "right", isHeavy: isLeft };
}

/** The strongest weapon held for someone with some attributes, or null for bare hands. */
export function strongestOf(gear: Gear, attributes: Attributes): WeaponItem | null {
	let strengthOf = (item: WeaponItem) => powerOf(item) * skillWith(item.weapon, attributes);
	let [first = null, second = null] = weaponsOf(gear);
	if (first === null || second === null) return first;
	return strengthOf(second) > strengthOf(first) ? second : first;
}

/** What training makes of a weapon; fists count as the starting sword. */
export function skillOf(item: WeaponItem | null, attributes: Attributes): number {
	return skillWith(item?.weapon ?? "long-sword", attributes);
}

/** The hit a swing is in the middle of; null for the pause after a shot. */
export function blowOf({ isHeavy, step, weapon }: HeroAction & { kind: "swing" }): Blow | null {
	if (isShooting(weapon)) return null;
	let { chain, heavy } = MOVES[weapon];
	let hits = isHeavy && heavy !== null ? heavy : chain;
	return hits[Math.min(step, hits.length - 1)]!;
}

/** Seconds a swing lasts, or the pause after a shot. */
export function timeOf(action: HeroAction & { kind: "swing" }): number {
	let { isHeavy, step, weapon } = action;
	if (isShooting(weapon)) return SHOTS[weapon][isHeavy ? "heavy" : "chain"][step]?.rest ?? 0;
	return blowOf(action)?.time ?? 0;
}

/** Whether each hand has a weapon of its own. */
export function hasPair(gear: Gear): boolean {
	return weaponsOf(gear).length === 2;
}

/** The power of a hit with a hand's weapon, after its material, training and the hits before it. */
export function powerWith(game: Game, hand: Hand, base: number): number {
	let { attributes, gear, growth } = game.progress;
	let item = heldIn(gear, hand)?.item ?? null;
	let hits = Math.min(COMBO.limit, game.hero.combo.hits);
	let power = base * game.effects.power * (1 + hits * COMBO.bonus);
	let worth = worthOf(growth, attributes);
	let skill = skillOf(item, worth) / skillOf(strongestOf(gear, worth), worth);
	let share = hasPair(gear) ? PAIR.power : 1;
	return power * skill * bladeOf(item).power * share;
}

/**
 * The hand whose button raises a guard: the one with the shield while it lasts, or the left one with a
 * pair of cestus.
 */
export function guardHand(gear: Gear): Hand | null {
	let both = twoHanderOf(gear);
	if (both !== null) return WEAPONS[both.weapon].guards > 0 ? "left" : null;
	return guardOf(gear).condition > 0 ? shieldHand(gear) : null;
}

/** A guard, and the hand that keeps what wears by it. */
export interface Defense extends Guard {
	kept: Hand;
}

/** The side behind each facing. */
const BEHIND = { down: "up", up: "down", left: "right", right: "left" } as const;

/**
 * The shield on the back of a rider, against a hit. It stops one from behind without stamina and gives none
 * back, wears faster than in the hand, and lets through the blows of strong foes and bosses.
 */
export function backGuard({ hero, progress }: Game, hit: Pick<Hit, "strong">): Defense | null {
	let { gear } = progress;
	let kept = shieldHand(gear);
	if (kept === null || hit.strong === true || riddenBy(hero) === null) return null;
	let { condition, wear = 1 } = guardOf(gear);
	return {
		facing: BEHIND[hero.facing],
		time: 0,
		condition,
		wear: wear * BACK_SHIELD.wear,
		cost: 0,
		window: -1,
		kept,
	};
}

/** Whether anything in the hands can give an attack back: a shield, a short weapon of a pair, or Gleipnir. */
export function canReturn(gear: Gear): boolean {
	if (twoHanderOf(gear)?.unique === "gleipnir" || guardOf(gear).condition > 0) return true;
	return hasPair(gear) && weaponsOf(gear).some(({ weapon }) => WEAPONS[weapon].isShort);
}

/**
 * What stands in front of the character right now: a raised shield, the cestus against light hits, or a
 * short weapon beside another weapon, which only meets an attack in the first moment of its strike.
 */
export function defenseOf(game: Game): Defense | null {
	let { hero, progress } = game;
	let { gear } = progress;
	let { action, facing } = hero;
	if (hero.guard !== null) {
		let kept = shieldHand(gear);
		if (kept !== null) return { facing, time: hero.guard, ...guardOf(gear), kept };
		let both = twoHanderOf(gear);
		if (both === null) return null;
		if (both.unique === "gleipnir") {
			return { facing, time: hero.guard, condition: both.condition, kept: "right" };
		}
		let holds = WEAPONS[both.weapon].guards;
		return {
			facing,
			time: hero.guard,
			condition: both.condition,
			window: -1,
			holds,
			kept: "right",
		};
	}
	if (action.kind !== "swing" || !hasPair(gear)) return null;
	let own = weaponIn(gear, action.hand);
	if (own === null || !WEAPONS[own.weapon].isShort) return null;
	let window = Math.min(PARRY.window, PAIR_PARRY);
	let { condition } = own;
	return { facing, time: action.time, condition, window, holds: 0, kept: action.hand };
}
