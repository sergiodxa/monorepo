/**
 * What each hand of the character holds and does: the weapon a button strikes with, how hard it hits
 * after gear, training and the combo, and what either hand can put between an attack and a wound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Guard } from "../combat";
import type { Game } from "../engine";
import type { Gear, Hand, HeroAction, WeaponItem } from "../types";

import { COMBO, OFF_HAND_PARRY, PARRY, WEAPONS } from "../balance";
import { bladeOf, guardOf } from "../gear";
import { worthOf } from "../growth/layers";
import { skillWith } from "../items";

import type { Blow, Fighting } from "./moves";

import { BOW, isTwoHanded, MOVES } from "./moves";

/** What a hand strikes with. */
export interface Held {
	weapon: Fighting;
	/** The piece itself, or null for a bare fist. */
	item: WeaponItem | null;
}

/** The share of its power a short weapon keeps in the off hand. */
export const OFF_HAND_POWER = 0.8;

/**
 * What a hand strikes with: its own weapon, or for the off hand the same one when it takes both hands.
 * Null for a hand with a shield, or an empty one beside a weapon for one hand.
 */
export function heldIn({ main, off }: Gear, hand: Hand): Held | null {
	if (hand === "off" && off !== null) {
		return off.type === "weapon" ? { weapon: off.weapon, item: off } : null;
	}
	let held: Held =
		main === null ? { weapon: "fists", item: null } : { weapon: main.weapon, item: main };
	return hand === "main" || isTwoHanded(held.weapon) ? held : null;
}

/** The hit a swing is in the middle of; null while a bow recovers from a shot. */
export function blowOf({ hand, step, weapon }: HeroAction & { kind: "swing" }): Blow | null {
	if (weapon === "bow") return null;
	let { chain, heavy } = MOVES[weapon];
	let hits = hand === "off" && heavy !== null ? heavy : chain;
	return hits[Math.min(step, hits.length - 1)]!;
}

/** Seconds a swing lasts, or the pause after an arrow. */
export function timeOf(action: HeroAction & { kind: "swing" }): number {
	let blow = blowOf(action);
	if (blow !== null) return blow.time;
	return BOW[action.hand === "off" ? "heavy" : "chain"][action.step]?.rest ?? 0;
}

/** The power of a hit with a hand's weapon, after its material, training and the hits before it. */
export function powerWith(game: Game, hand: Hand, base: number): number {
	let { attributes, gear, growth } = game.progress;
	let held = heldIn(gear, hand);
	let hits = Math.min(COMBO.limit, game.hero.combo.hits);
	let power = base * game.effects.power * (1 + hits * COMBO.bonus);
	if (hand === "main" || held === null || held.item === gear.main) {
		return power * bladeOf(gear).power;
	}
	let worth = worthOf(growth, attributes);
	let trained = skillWith(gear.main?.weapon ?? "long-sword", worth);
	let skill = held.item === null ? 1 : skillWith(held.item.weapon, worth) / trained;
	return power * skill * bladeOf({ ...gear, main: held.item }).power * OFF_HAND_POWER;
}

/** Whether holding the off hand's button raises a guard: with a shield, or with a pair of cestus. */
export function canGuard(game: Game): boolean {
	let { gear } = game.progress;
	if (gear.off?.type === "shield") return game.hero.shield > 0;
	return gear.off === null && gear.main !== null && WEAPONS[gear.main.weapon].guards > 0;
}

/**
 * What stands in front of the character right now: a raised shield, the cestus against light hits, or
 * a short weapon in the off hand, which only meets an attack in the first moment of its strike.
 */
export function defenseOf(game: Game): Guard | null {
	let { hero, progress } = game;
	let { gear } = progress;
	let { action, facing } = hero;
	if (hero.guard !== null) {
		if (gear.off?.type === "shield") return { facing, time: hero.guard, ...guardOf(gear) };
		if (gear.main === null || !canGuard(game)) return null;
		let holds = WEAPONS[gear.main.weapon].guards;
		return { facing, time: hero.guard, condition: gear.main.condition, window: -1, holds };
	}
	if (action.kind !== "swing" || action.hand !== "off" || gear.off?.type !== "weapon") return null;
	let window = Math.min(PARRY.window, OFF_HAND_PARRY);
	return { facing, time: action.time, condition: gear.off.condition, window, holds: 0 };
}
