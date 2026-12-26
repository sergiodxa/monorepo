/**
 * What an ally is, and what the rest of the game asks about one: how strong it is now, whether it can be
 * hit and whom a foe goes for. Its strength is always read from the character's magic as it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { SpellEffect } from "../magic/spells";
import type { Facing, Foe, FoeSpecies, Hero, Vector } from "../types";

import { isBoss } from "../foes/bosses";
import { weaveOf } from "../gods";
import { alliesOf, mightOf } from "../magic/objects";
import { effectsAt, lastLevelOf, SPELLBOOK, statsAt } from "../magic/spells";
import { isVeiled } from "../veil";

import type { AllyData } from "./ally";
import type { AllyKind } from "./kinds/index";

import { ALLY_EFFECTS, BOSS_HEEDS, GROWS, KEEPS_AT, LASTS } from "./balance";
import { numbersOf } from "./forms";
import { ALLIES } from "./kinds/index";

/** What an ally is doing, for how long, and where a strike goes. */
export type AllyAction =
	| { kind: "rise"; time: number }
	| { kind: "free"; time: number }
	| { kind: "windup"; time: number; aim: Vector; isAgain?: boolean }
	| { kind: "strike"; time: number; aim: Vector; isAgain?: boolean; struck: Set<Foe> }
	| { kind: "rest"; time: number }
	| { kind: "stagger"; time: number; push: Vector };

/** Where the character sent an ally: at a foe until it falls, or to a spot for a while. */
export interface AllyOrder {
	foe: Foe | null;
	spot: Vector;
	/** Seconds it has been with nobody to fight, there or without getting closer to the spot. */
	idle: number;
}

/** A place that glows where an ally of fire has just walked. */
export interface Ember extends Vector {
	/** Seconds since it was left. */
	time: number;
}

/** Somebody a spell called to fight beside the character. Its place is where its feet are. */
export interface Ally extends Vector {
	kind: AllyKind;
	/** The species it was, for a foe that rose again, and null for any other. */
	species: FoeSpecies | null;
	/**
	 * What it fights as, the one it fights as now, which for a double follows the weapon the character holds,
	 * and how many attacks it has made.
	 */
	readonly forms: readonly AllyData[];
	form: AllyData;
	turn: number;
	/** The level of its spell, which goes up with it. */
	level: number;
	/** What is left of its life, from 1 to 0. */
	life: number;
	/** Seconds left before it is gone; infinite for one that stays until it falls. */
	left: number;
	/** Whether the favor of Hecate was in the spell that called it. */
	isWoven: boolean;
	facing: Facing;
	action: AllyAction;
	/** Pixels walked, for its steps. */
	walked: number;
	/** Seconds left out of harm after a hit, since the last hit, and until it can stun again. */
	safe: number;
	sinceHit: number;
	stuns: number;
	/** Seconds until it can stand in the way of another blow meant for the character. */
	covers: number;
	/** Seconds it has gone after the character without getting closer. */
	stuck: number;
	/** The foe it fights. */
	target: Foe | null;
	/** Where the character sent it, or null while it chooses by itself. */
	order: AllyOrder | null;
	/** Seconds since the last order, for its answer to show. */
	sinceSent: number;
	/** The foes it has already hit, each of which practised its spell once. */
	readonly met: WeakSet<Foe>;
	/** The foes of this room its hits have given the effects of the character's gear to, by id. */
	readonly given: Set<number>;
	/** The embers it has left in this room, from the oldest. */
	embers: Ember[];
	/** The foes it has gone for since its last signal, each once. */
	leapt: Foe[];
}

/** Something an ally shot, on its way: a dart of the mage or an arrow. */
export interface Dart extends Vector {
	owner: Ally;
	velocity: Vector;
	/** The distance it can still fly. */
	left: number;
	target: Foe | null;
	/** The foes it has gone through, and how many more it can. */
	readonly passed: Set<Foe>;
	through: number;
}

/** Whoever a foe can go for; another foe, only for a confused one. */
export type Quarry = Hero | Ally | Foe;

/** An ally as it is called: still rising, whole, with nobody to fight yet. */
export function createAlly(
	kind: AllyKind,
	{ x, y }: Vector,
	{
		isWoven = false,
		level = 1,
		life = 1,
		species = null,
	}: Partial<Pick<Ally, "isWoven" | "level" | "life" | "species">> = {},
): Ally {
	let forms = numbersOf(kind, species);
	return {
		kind,
		species,
		forms,
		form: forms[0]!,
		turn: 0,
		left: Infinity,
		x,
		y,
		level,
		life,
		isWoven,
		facing: "down",
		action: { kind: "rise", time: 0 },
		walked: 0,
		safe: 0,
		sinceHit: Infinity,
		stuns: 0,
		covers: 0,
		stuck: 0,
		target: null,
		order: null,
		sinceSent: Infinity,
		met: new WeakSet(),
		given: new Set(),
		embers: [],
		leapt: [],
	};
}

/** Whether an ally has an effect of its spell already. */
export function hasEffect(
	{ kind, level }: Pick<Ally, "kind" | "level">,
	effect: SpellEffect,
): boolean {
	return effectsAt(ALLIES[kind].spell, level).has(effect);
}

/** The power of an ally's hit now, by its spell, the character's magic and what they hold. */
export function powerOfAlly(game: Game, ally: Ally): number {
	let { magicStats, progress } = game;
	let { isWoven, kind, level } = ally;
	let woven = isWoven ? (weaveOf(progress)?.power ?? 1) : 1;
	return (
		statsAt(ALLIES[kind].spell, level).power *
		mightOf(magicStats, ALLIES[kind].spell) ** GROWS *
		alliesOf(magicStats, ALLIES[kind].spell).power *
		auraPower(game, ally) *
		woven
	);
}

/** The allies whose aura reaches another one of their branch. */
export function auraOn({ allies }: Pick<Game, "allies">, ally: Ally): Ally[] {
	let { element } = SPELLBOOK[ALLIES[ally.kind].spell];
	return allies.filter((one) => {
		let { aura, spell } = ALLIES[one.kind];
		if (aura === undefined || one === ally || one.action.kind === "rise") return false;
		let far = Math.hypot(one.x - ally.x, one.y - ally.y);
		return SPELLBOOK[spell].element === element && far <= aura.radius;
	});
}

/** What the auras around an ally multiply its hits by. */
function auraPower(game: Pick<Game, "allies">, ally: Ally): number {
	return auraOn(game, ally).reduce((all, { kind }) => all * (ALLIES[kind].aura?.power ?? 1), 1);
}

/** What the character's magic, or their weapon, and the practice of a spell multiply the life of its ally by; 1 untrained. */
function trainedLife(power: number, level: number): number {
	let { magic, practice } = LASTS;
	let doubled = Math.log2(Math.max(1, power));
	let practised = Math.log1p((level - 1) / practice.pace);
	return (1 + magic.share * doubled ** magic.bend) * (1 + practice.gain * practised);
}

/** The power of the hits that would end an ally with all of its life. */
export function wholeOfAlly(
	{ magicStats }: Game,
	ally: Pick<Ally, "form" | "kind" | "level">,
): number {
	let { life, spell } = ally.form;
	let share = Math.min(1, (ally.level - 1) / (lastLevelOf(spell) - 1));
	let grown = life.from + (life.to - life.from) * share;
	let endures = hasEffect(ally, "endure") ? ALLY_EFFECTS.endure : 1;
	return (
		grown *
		endures *
		trainedLife(mightOf(magicStats, spell), ally.level) *
		alliesOf(magicStats, spell).life
	);
}

/** Whether an ally is out of sight: one that stalks is, except from its signal until just after its blow. */
export function isInHiding({ action, kind }: Pick<Ally, "action" | "kind">): boolean {
	let { stalks } = ALLIES[kind];
	if (stalks === undefined || action.kind === "rise") return false;
	return action.kind === "free" || (action.kind === "rest" && action.time > stalks.veils);
}

/** Whether foes know about an ally, and can notice it or go for it. */
export function isNoticed({ kind }: Pick<Ally, "kind">): boolean {
	return ALLIES[kind].stalks === undefined;
}

/** Whether an ally is out of reach, under the floor on its way to a foe. */
export function isAway({ action, form }: Pick<Ally, "action" | "form">): boolean {
	return form.dives !== undefined && action.kind === "strike";
}

/** Whether an ally is up in the air, out of reach: one that flies, until it comes down to strike. */
export function isAloft({ action, kind }: Pick<Ally, "action" | "kind">): boolean {
	return ALLIES[kind].flies === true && (action.kind === "free" || action.kind === "windup");
}

/** Whether an attack can land on an ally: it stands in sight and within reach, and the last one was a moment ago. */
export function isOpenToHits(ally: Ally): boolean {
	if (ally.action.kind === "rise" || ally.safe > 0) return false;
	return !isInHiding(ally) && !isAway(ally) && !isAloft(ally);
}

/** How far a foe counts somebody: their distance, shorter for whoever draws it. */
function countedFar(foe: Foe, one: Quarry, isAlly: boolean): number {
	let distance = Math.hypot(one.x - foe.x, one.y - foe.y);
	if (!isAlly) return distance;
	let { draws } = (one as Ally).form;
	return distance * (isBoss(foe.species) ? 1 + (draws - 1) * BOSS_HEEDS : draws);
}

/**
 * Whom a foe goes for from now on: the nearest, with the ones who draw it counted as nearer. A character
 * nobody sees counts as further than any of their allies.
 */
export function chooseQuarry({ allies, hero }: Game, foe: Foe, now: Quarry): Quarry {
	let best: Quarry = hero;
	let near = countedFar(foe, hero, false) * (now === hero ? KEEPS_AT : 1);
	let least = isVeiled(hero) ? Infinity : near;
	for (let ally of allies) {
		if (ally.action.kind === "rise" || !isNoticed(ally)) continue;
		let far = countedFar(foe, ally, true) * (now === ally ? KEEPS_AT : 1);
		if (far >= least) continue;
		[best, least] = [ally, far];
	}
	return best;
}

/** Whom a foe is after: another foe while it is confused, the ally it chose while they stand, or the character. */
export function quarryOf({ allies, hero }: Pick<Game, "allies" | "hero">, foe: Foe): Quarry {
	let rival = foe.mind?.confused?.at ?? null;
	if (rival !== null) return rival;
	let chosen = foe.mind?.quarry ?? null;
	return chosen !== null && allies.includes(chosen) ? chosen : hero;
}

/** Whether somebody a foe goes for is an ally. */
export function isAlly(one: Quarry): one is Ally {
	return "met" in one;
}
