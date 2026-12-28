/**
 * What the body does in the middle of a fight: what a hard skin leaves of a hit, how a frenzy changes every blow, and
 * how a fist thrown far away goes on with the combo.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../../combat";
import type { Game } from "../../../engine";
import type { Foe, Gear, HeroAction } from "../../../types";
import type { HitEffects } from "../../../weapons/effects";
import type { Boon } from "../../boons";
import type { SpellId } from "../../spells";

import { COMBO } from "../../../balance";
import { isBoss } from "../../../foes/bosses";
import { isLone } from "../../../foes/guardian";
import { isBeaten, isRenowned } from "../../../foes/state";
import { isSteady, steadyAfter } from "../../../foes/traits";
import { stun } from "../../../weapons/effects";
import { SPELL_EARNS } from "../../balance";
import { boonOf } from "../../boons";
import { SPELLBOOK } from "../../spells";

import { FRENZY, SKIN } from "./balance";

/** When each foe can hurt its hand on a skin again, by the seconds that skin has left. */
const SORE = new WeakMap<Boon, Map<number, number>>();

/** The swing that last shook the floor in each frenzy, so one that reaches many foes shakes it once. */
const SHOOK = new WeakMap<Boon, number>();

/** Whether somebody fights with their fists, bare or in a pair of cestus. */
export function isBoxing({ left, right }: Pick<Gear, "left" | "right">): boolean {
	return [left, right].every(
		(piece) => piece === null || (piece.type === "weapon" && piece.weapon === "cestus"),
	);
}

/** What a hard skin leaves of the power of a hit; all of it without one. */
export function hardened({ hero }: Pick<Game, "hero">): number {
	let boon = boonOf(hero, "hard-skin");
	return boon === null ? 1 : SKIN.takes / boon.power;
}

/** Whether a hit leaves the character doing what they were doing. Somebody on their way out is still cut short. */
export function isUnmoved({ hero }: Pick<Game, "hero">): boolean {
	return boonOf(hero, "hard-skin") !== null && hero.action.kind !== "recall";
}

/** Has a foe hurt its hand on the skin, unless it is too great for it or did so a moment ago. */
function numb(boon: Boon, foe: Foe): void {
	let sore = SORE.get(boon) ?? new Map<number, number>();
	SORE.set(boon, sore);
	if (boon.left > (sore.get(foe.id) ?? Infinity)) return;
	let isGreat = isLone(foe.species) || isBoss(foe.species) || isRenowned(foe);
	if (isGreat || isSteady(foe) || isBeaten(foe)) return;
	sore.set(foe.id, boon.left - SKIN.again);
	let seconds = SPELLBOOK["hard-skin"].stun ?? 0;
	stun(foe, seconds);
	steadyAfter(foe, seconds);
}

/** Notes a hit that met the hard skin: it trains the spell once for each foe, and does what the spell has learned. */
export function noteHardened(game: Game, { by }: Hit): void {
	let { hero, room } = game;
	let boon = boonOf(hero, "hard-skin");
	if (boon === null) return;
	game.emit("hardened", hero);
	if (boon.effects.has("stamina")) {
		hero.stamina = Math.min(game.effects.stamina, hero.stamina + SKIN.stamina);
	}
	let foe = by?.by === "foe" ? room.foes.find(({ id }) => id === by.id) : undefined;
	if (foe === undefined) return;
	learn(game, boon, foe);
	let isClose = Math.hypot(foe.x - hero.x, foe.y - hero.y) <= SKIN.near;
	if (boon.effects.has("stun") && isClose) numb(boon, foe);
}

/** Trains the spell of a boon: once for the cast, and magic for each foe it helped against. */
function learn(game: Game, boon: Boon, foe: Foe): void {
	if (boon.met.has(foe.id)) return;
	if (boon.met.size === 0) game.magic.practise(boon.spell);
	boon.met.add(foe.id);
	game.train("magic", SPELL_EARNS[SPELLBOOK[boon.spell].rank], foe);
}

/** How a frenzy plays the blows of a weapon: how fast, for how much stamina and how far they reach. */
export interface Rhythm {
	pace: number;
	cost: number;
	reach: number;
}

/** The rhythm of somebody calm. */
const CALM: Rhythm = { pace: 1, cost: 1, reach: 1 };

/** The rhythm of the blows of the character now; only what strikes from close has a frenzy. */
export function rhythmOf(
	{ hero, progress }: Pick<Game, "hero" | "progress">,
	action: HeroAction,
): Rhythm {
	let boon = boonOf(hero, "frenzy");
	if (boon === null) return CALM;
	if (action.kind !== "swing" && action.kind !== "spin" && action.kind !== "charge") return CALM;
	if (action.weapon === "bow") return CALM;
	return {
		pace: isBoxing(progress.gear) ? FRENZY.boxing : FRENZY.pace,
		cost: FRENZY.cost,
		reach: boon.effects.has("reach") ? FRENZY.reach : 1,
	};
}

/** What a frenzy adds to a blow. */
export interface Frenzied {
	power: number;
	bite: number;
	effects: HitEffects;
}

/** A blow with a clear head. */
const SOBER: Frenzied = { power: 1, bite: 0, effects: {} };

/** What a frenzy adds to a blow from close, which stuns when it ends a chain once the spell has learned to. */
export function frenziedHit(
	{ hero }: Pick<Game, "hero">,
	isMelee: boolean,
	isFinal: boolean,
): Frenzied {
	let boon = boonOf(hero, "frenzy");
	if (boon === null || !isMelee) return SOBER;
	let { numbers, stun: seconds = 0 } = SPELLBOOK.frenzy;
	return {
		power: boon.power,
		bite: numbers.bite,
		effects: isFinal && boon.effects.has("stun") ? { stun: seconds } : {},
	};
}

/**
 * Notes a blow of a frenzy that reached a foe, and answers the share of it that the foes around get: none unless it
 * is the last of its chain, once for each swing.
 */
export function noteFrenzied(
	game: Game,
	foe: Foe,
	{
		isFinal,
		isMelee,
		swing = 0,
	}: { isFinal: boolean; isMelee: boolean; swing?: number | undefined },
): number {
	let boon = boonOf(game.hero, "frenzy");
	if (boon === null || !isMelee) return 0;
	learn(game, boon, foe);
	if (!isFinal || !boon.effects.has("area") || SHOOK.get(boon) === swing) return 0;
	SHOOK.set(boon, swing);
	game.emit("shook", foe);
	return FRENZY.quake;
}

/** What the combo adds to a spell of the character: a far fist counts as one more blow of it. */
export function comboOf({ hero }: Pick<Game, "hero">, spell: SpellId): number {
	return spell === "far-fist" ? 1 + Math.min(COMBO.limit, hero.combo.hits) * COMBO.bonus : 1;
}

/** Has a far fist that reached a foe go on with the combo. */
export function goOnWith({ hero }: Pick<Game, "hero">, spell: SpellId): void {
	if (spell !== "far-fist") return;
	hero.combo.hits++;
	hero.combo.time = COMBO.window;
}
