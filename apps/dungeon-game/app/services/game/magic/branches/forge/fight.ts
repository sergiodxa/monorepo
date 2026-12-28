/**
 * What the forge does in the middle of a fight: what an enchanted weapon adds to a hit, and how a floating
 * shield stops one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../../combat";
import type { Game } from "../../../engine";
import type { Foe, Vector } from "../../../types";
import type { HitEffects } from "../../../weapons/effects";

import { isBoss } from "../../../foes/bosses";
import { isLone } from "../../../foes/guardian";
import { isBeaten, isRenowned } from "../../../foes/state";
import { isSteady } from "../../../foes/traits";
import { hurt } from "../../../strikes";
import { push } from "../../../weapons/effects";
import { SPELL_EARNS } from "../../balance";
import { boonOf } from "../../boons";
import { SPELLBOOK } from "../../spells";

import { EDGE, FLOATING } from "./balance";

/** What the forge adds to a hit of the weapon in the hands. */
export interface Forged {
	power: number;
	bite: number;
	effects: HitEffects;
}

/** A hit with a weapon as it is. */
const UNFORGED: Forged = { power: 1, bite: 0, effects: {} };

/** What an enchanted weapon adds to its hits, or a plain hit once it is not. */
export function forgedHit({ hero }: Pick<Game, "hero">): Forged {
	let boon = boonOf(hero, "enchanted-edge");
	if (boon === null) return UNFORGED;
	return {
		power: boon.power,
		bite: SPELLBOOK["enchanted-edge"].numbers.bite,
		effects: { pierce: EDGE.pierce, ...(boon.effects.has("burn") ? { burn: EDGE.burn } : {}) },
	};
}

/**
 * Notes a hit of the weapon that reached a foe: it keeps a floating shield turning, and one with an enchanted
 * weapon trains its spell, once for each foe and once for each cast.
 */
export function noteForged(game: Game, foe: Foe): void {
	let shield = boonOf(game.hero, "floating-shield");
	if (shield !== null) shield.left = Math.min(shield.length, shield.left + FLOATING.each);
	let edge = boonOf(game.hero, "enchanted-edge");
	if (edge === null || edge.met.has(foe.id)) return;
	if (edge.met.size === 0) game.magic.practise(edge.spell);
	edge.met.add(foe.id);
	game.train("magic", SPELL_EARNS.basic, foe);
}

/** Has a foe that struck from close feel the shield, by what the spell has learned. */
function answer(game: Game, foe: Foe, { direction }: Hit): void {
	let boon = boonOf(game.hero, "floating-shield");
	if (boon === null || isBeaten(foe)) return;
	let { effects, power, spell } = boon;
	let back: Vector = { x: -direction.x, y: -direction.y };
	let isGreat = isLone(foe.species) || isBoss(foe.species) || isRenowned(foe);
	if (effects.has("push") && !isGreat && !isSteady(foe)) push(foe, back, FLOATING.shove);
	if (!effects.has("reflect")) return;
	let { arms } = game.magicStats;
	let blow: Hit = { power: power * (arms?.power ?? 1), direction: back };
	if (arms !== undefined) blow.damage = arms.damage;
	hurt(game, foe, blow, 0, { bite: FLOATING.bite, harm: "spell", spell });
}

/** Puts the floating shield in front of a hit, when there is one, and answers whether it did. */
export function isDeflected(game: Game, hit: Hit): boolean {
	let { hero } = game;
	let shield = boonOf(hero, "floating-shield");
	if (shield === null || shield.uses <= 0) return false;
	shield.uses--;
	game.emit("deflected", hero);
	game.magic.practise(shield.spell);
	let id = hit.by?.by === "foe" ? hit.by.id : null;
	let foe = game.room.foes.find((one) => one.id === id);
	if (foe === undefined) return true;
	game.train("magic", SPELL_EARNS.advanced, foe);
	if (Math.hypot(foe.x - hero.x, foe.y - hero.y) <= FLOATING.near) answer(game, foe, hit);
	return true;
}
