/**
 * What war does in the middle of a fight: the blows a cry made stronger, and what everybody on the side of
 * the character gains near a banner, whether it is in the floor or in the hands of who carries it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "../../../allies/state";
import type { Game } from "../../../engine";
import type { Foe, Vector } from "../../../types";
import type { Boon } from "../../boons";
import type { SpellId } from "../../spells";

import { ALONE } from "../../../allies/balance";
import { hasEffect } from "../../../allies/state";
import { mend } from "../../../casting";
import { breathe } from "../../../strikes";
import { SPELL_EARNS } from "../../balance";
import { boonOf } from "../../boons";
import { knownSpell } from "../../progress";
import { effectsAt, statsAt } from "../../spells";

import { BANNER, CRY } from "./balance";

/** The last swing each cry went into, since all that one swing reaches is one blow. */
const SPENT = new WeakMap<Boon, number>();

/** What a cry adds to a blow of the weapon in the hands. */
export interface Roused {
	power: number;
	bite: number;
}

/** A blow with no cry before it. */
const CALM: Roused = { power: 1, bite: 0 };

/** Whether a swing is the one a cry has already gone into. */
function isSpentOn(cry: Boon, swing: number | undefined): boolean {
	return swing !== undefined && SPENT.get(cry) === swing;
}

/** What the last cry adds to a blow, or nothing once it has gone into as many as it could. */
export function rousedHit({ hero }: Pick<Game, "hero">, swing?: number): Roused {
	let cry = boonOf(hero, "battle-cry");
	if (cry === null || (cry.uses <= 0 && !isSpentOn(cry, swing))) return CALM;
	return { power: 1 + CRY.share * (cry.power - 1), bite: CRY.bite };
}

/** What the last cry leaves of the power of a hit on the character, while some of its blows wait. */
export function steadied({ hero }: Pick<Game, "hero">): number {
	return boonOf(hero, "battle-cry") === null ? 1 : CRY.steady;
}

/**
 * Spends the cry on a blow that has landed, once for each swing. One that shoved nobody trains its spell with
 * the first of them.
 */
export function noteRoused(game: Game, foe: Foe, swing?: number): void {
	let cry = boonOf(game.hero, "battle-cry");
	if (cry === null || isSpentOn(cry, swing)) return;
	if (cry.met.size === 0) {
		game.magic.practise(cry.spell);
		game.train("magic", SPELL_EARNS.basic, foe);
	}
	cry.met.add(foe.id);
	if (swing !== undefined) SPENT.set(cry, swing);
	cry.uses--;
}

/** The share a blow gains from a spell that raises a banner, by its level. */
function gainOf(spell: SpellId, level: number, share: number): number {
	return statsAt(spell, level).power * share;
}

/** How near whoever carries a standard somebody has to be. */
export function flownBy({ form, kind, level }: Pick<Ally, "form" | "kind" | "level">): number {
	let { rallies } = form;
	if (rallies === undefined) return 0;
	return hasEffect({ kind, level }, "reach") ? rallies.wider : rallies.radius;
}

/** Whether somebody stands in what a banner covers. */
function isNear(one: Vector, at: Vector, radius: number): boolean {
	return Math.hypot(one.x - at.x, one.y - at.y) <= radius;
}

/** The banners in the floor that somebody stands near. */
function bannersNear({ magic }: Pick<Game, "magic">, one: Vector) {
	return magic.field.zones.filter(
		(zone) => zone.kind === "banner" && isNear(one, zone, zone.radius),
	);
}

/** Those who carry a standard near somebody. */
function bearersNear({ allies }: Pick<Game, "allies">, one: Vector): Ally[] {
	return allies.filter(
		(ally): ally is Ally =>
			ally.mate === null &&
			ally.form.rallies !== undefined &&
			ally.action.kind !== "rise" &&
			isNear(one, ally, flownBy(ally)),
	);
}

/**
 * What everything somebody on the side of the character does is multiplied by where they stand. A banner in
 * the floor and one that is carried add up, and two of the same kind count as the best of them.
 */
export function rallyAt(game: Game, one: Vector): number {
	let planted = 0;
	let carried = 0;
	for (let { cast } of bannersNear(game, one)) {
		let level = knownSpell(game.progress.magic, cast.spell)?.level ?? 1;
		if (cast.spell === "banner") planted = Math.max(planted, gainOf("banner", level, BANNER.gains));
		else carried = Math.max(carried, cast.power);
	}
	for (let { form, level } of bearersNear(game, one)) {
		carried = Math.max(carried, gainOf("standard-bearer", level, form.rallies!.gains));
	}
	return 1 + planted + carried;
}

/** Has the banner somebody stands near practise with the first foe a blow of theirs reaches. */
export function noteRally(game: Game, one: Vector, foe: Foe): void {
	for (let { cast } of bannersNear(game, one)) {
		if (cast.spell !== "banner" || cast.reached.size > 0) continue;
		cast.reached.add(foe.id);
		game.magic.practise(cast.spell);
		game.train("magic", SPELL_EARNS.advanced, foe);
	}
}

/** How long the character has stood wounded near each of those who carry a standard. */
const TENDED = new WeakMap<Ally, number>();

/**
 * Gives life back to everybody else who fights near a standard, and treats a wound of the character once
 * they have stood by it for long enough, which each floor of a trip allows once.
 */
export function stepStandard(game: Game, ally: Ally, seconds: number): void {
	let { rallies } = ally.form;
	if (rallies === undefined) return;
	let { allies, hero } = game;
	let radius = flownBy(ally);
	if (game.leftAlone < ALONE.grace) {
		for (let other of allies) {
			if (other === ally || other.action.kind === "kneel" || !isNear(other, ally, radius)) continue;
			other.life = Math.min(1, other.life + rallies.mends * seconds);
		}
	}
	if (!isNear(hero, ally, radius)) return;
	if (hasEffect(ally, "stamina")) breathe(game, rallies.stamina * seconds);
	let tended = hero.wounds > 0 ? (TENDED.get(ally) ?? 0) + seconds : 0;
	TENDED.set(ally, tended);
	if (tended < rallies.treats) return;
	TENDED.set(ally, 0);
	if (mend(game, 1) > 0) game.emit("tended", hero);
}

/** Leaves the standard of one who falls in the floor for a while, once their spell has learned to. */
export function dropStandard(game: Game, { form, kind, level, x, y }: Ally): void {
	let { rallies } = form;
	if (rallies === undefined || !hasEffect({ kind, level }, "area")) return;
	game.magic.field.zones.push({
		kind: "banner",
		cast: {
			spell: "standard-bearer",
			power: gainOf("standard-bearer", level, rallies.gains),
			effects: effectsAt("standard-bearer", level),
			reached: new Set(),
		},
		x,
		y,
		half: { x: 0, y: 0 },
		radius: flownBy({ form, kind, level }),
		time: 0,
		length: rallies.stays,
		every: Infinity,
		power: 0,
		bite: 0,
		chase: 0,
		next: new Map(),
	});
}
