/**
 * The spells of every branch put together, the effect each has gained at a level, and what its damage,
 * mana and cooldown are at any level in between.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EffectId } from "../types";

import type { Growth, SpellData } from "./branch";
import type { Branches } from "./branches/index";

import { PAST_LAST } from "./balance";
import { BRANCHES } from "./branches/index";

/** The branches of magic, in the order the menus and the wiki show them. */
export const SPELL_ELEMENTS = Object.keys(BRANCHES) as ReadonlyArray<SpellElement>;

/** What a spell is made of, which is the branch it belongs to. */
export type SpellElement = keyof Branches;

/** One of the spells. */
export type SpellId = {
	[Element in SpellElement]: keyof Branches[Element]["spells"];
}[SpellElement];

/** The spells, by branch and from basic to the last rank. */
export const SPELLS = Object.values(BRANCHES).flatMap(({ spells }) =>
	Object.keys(spells),
) as unknown as readonly [SpellId, ...SpellId[]];

/** How advanced a spell can be, from the first to the last a character learns. */
export const SPELL_RANKS = ["basic", "advanced", "superior", "ancestral"] as const;

/** How advanced a spell is; the superior ones need a chant. */
export type SpellRank = (typeof SPELL_RANKS)[number];

/**
 * What a level gives a spell: an effect of the list shared with equipment, `reach`, which makes the
 * spell's own shape larger, `soak`, which wets foes for longer, or what an ally learns: to last longer, to
 * give a hit back, and to stand in the way of one meant for the character.
 */
export type SpellEffect = EffectId | "reach" | "soak" | "endure" | "reflect" | "cover";

/** An effect and the level that gives it. */
export interface Improvement {
	level: number;
	effect: SpellEffect;
}

/** Whether the button of a spell is held for a while before it leaves. */
export function needsChant(spell: SpellId): boolean {
	return SPELLBOOK[spell].numbers.chant > 0;
}

/** What a spell is, whoever casts it. */
export interface Spell extends SpellData {
	element: SpellElement;
}

/** Every spell with its improvements. What each does at level 1 is the spell itself. */
export const SPELLBOOK = Object.fromEntries(
	SPELL_ELEMENTS.flatMap((element) =>
		Object.entries<SpellData>(BRANCHES[element].spells).map(([id, spell]) => [
			id,
			{ element, ...spell },
		]),
	),
) as Readonly<Record<SpellId, Spell>>;

/** The level of a spell's last effect; past it only the damage grows. */
export function lastLevelOf(spell: SpellId): number {
	return SPELLBOOK[spell].improvements.at(-1)!.level;
}

/** The effects a spell has at a level. */
export function effectsAt(spell: SpellId, level: number): ReadonlySet<SpellEffect> {
	let { improvements, innate = [] } = SPELLBOOK[spell];
	let gained = improvements.filter((one) => one.level <= level).map(({ effect }) => effect);
	return new Set([...innate, ...gained]);
}

/** The next effect a spell will gain, or null once it has them all. */
export function nextImprovement(spell: SpellId, level: number): Improvement | null {
	return SPELLBOOK[spell].improvements.find((one) => one.level > level) ?? null;
}

/** What a spell does and costs at a level, before the character's magic. */
export interface SpellStats {
	power: number;
	mana: number;
	cooldown: number;
}

/**
 * The numbers of a spell at a level: they move evenly up to the last effect, the price from the first one
 * on, so a spell stays within reach of whoever has just found it. Past the last effect the wait stays, and the
 * power and the price grow by less with each level. The price always rises slower than the power.
 */
export function statsAt(spell: SpellId, level: number): SpellStats {
	let { cooldown, mana, power } = SPELLBOOK[spell].numbers;
	let last = lastLevelOf(spell);
	/** Where a number is on its way from a level to the last effect. */
	function grown({ from, to }: Growth, first = 1): number {
		let share = Math.min(1, Math.max(0, level - first) / (last - first));
		return from + (to - from) * share;
	}
	let beyond = Math.log1p(Math.max(0, level - last) / PAST_LAST.pace);
	return {
		power: grown(power) * (1 + PAST_LAST.gain * beyond),
		mana: grown(mana, SPELLBOOK[spell].improvements[0]!.level) * (1 + PAST_LAST.costs * beyond),
		cooldown: grown(cooldown),
	};
}
