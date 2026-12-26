/**
 * The spells: the element and the rank of each, the effect it gains at each fixed level, and what
 * its damage, mana and cooldown are at any level in between.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EffectId } from "../types";

import { calledBy } from "../allies/balance";

import type { Growth } from "./balance";

import { DEEP_BAR, MANA, PAST_LAST, SPELL_NUMBERS } from "./balance";

/** The spells, by element and from basic to superior. */
export const SPELLS = [
	"fireball",
	"wall-of-flames",
	"meteor",
	"shard",
	"blizzard",
	"ice-prison",
	"spark",
	"chain-lightning",
	"storm",
	"gust",
	"whirlwind",
	"hurricane",
	"rock",
	"spikes",
	"golem",
	"ray-of-light",
	"sanctuary",
	"healing",
	"venom-dart",
	"mist",
	"eclipse",
	"skeleton-warrior",
	"skeleton-guard",
	"skeleton-mage",
] as const;

/** One of the spells. */
export type SpellId = (typeof SPELLS)[number];

/** The branches of magic, in the order the menus and the wiki show them. */
export const SPELL_ELEMENTS = [
	"fire",
	"ice",
	"lightning",
	"wind",
	"earth",
	"light",
	"darkness",
	"necromancy",
] as const;

/** What a spell is made of, which is the branch it belongs to. */
export type SpellElement = (typeof SPELL_ELEMENTS)[number];

/** How advanced a spell can be, from the first to the last a character learns. */
export const SPELL_RANKS = ["basic", "advanced", "superior"] as const;

/** How advanced a spell is; the superior ones need a chant. */
export type SpellRank = (typeof SPELL_RANKS)[number];

/**
 * What a level gives a spell: an effect of the list shared with equipment, `reach`, which makes the
 * spell's own shape larger, or what an ally learns: to last longer, and to give a hit back.
 */
export type SpellEffect = EffectId | "reach" | "endure" | "reflect";

/** An effect and the level that gives it. */
export interface Improvement {
	level: number;
	effect: SpellEffect;
}

/** What a spell is, whoever casts it. */
export interface Spell {
	element: SpellElement;
	rank: SpellRank;
	/** The effects it has from the first level, which no improvement tells about. */
	innate?: ReadonlyArray<SpellEffect>;
	/** Its improvements, from the first level to the last. */
	improvements: ReadonlyArray<Improvement>;
}

/** Every spell with its improvements. What each does at level 1 is the spell itself. */
export const SPELLBOOK: Readonly<Record<SpellId, Spell>> = {
	fireball: {
		element: "fire",
		rank: "basic",
		improvements: [
			{ level: 5, effect: "burn" },
			{ level: 10, effect: "explode" },
		],
	},
	"wall-of-flames": {
		element: "fire",
		rank: "advanced",
		improvements: [
			{ level: 5, effect: "burn" },
			{ level: 10, effect: "reach" },
			{ level: 20, effect: "push" },
		],
	},
	meteor: {
		element: "fire",
		rank: "superior",
		improvements: [
			{ level: 5, effect: "burn" },
			{ level: 10, effect: "stun" },
			{ level: 20, effect: "area" },
			{ level: 35, effect: "multiply" },
		],
	},
	shard: {
		element: "ice",
		rank: "basic",
		improvements: [
			{ level: 5, effect: "slow" },
			{ level: 10, effect: "pierce" },
		],
	},
	blizzard: {
		element: "ice",
		rank: "advanced",
		improvements: [
			{ level: 5, effect: "slow" },
			{ level: 10, effect: "reach" },
			{ level: 20, effect: "chase" },
		],
	},
	"ice-prison": {
		element: "ice",
		rank: "superior",
		improvements: [
			{ level: 5, effect: "slow" },
			{ level: 10, effect: "explode" },
			{ level: 20, effect: "area" },
			{ level: 35, effect: "multiply" },
		],
	},
	spark: {
		element: "lightning",
		rank: "basic",
		improvements: [
			{ level: 5, effect: "stun" },
			{ level: 10, effect: "multiply" },
		],
	},
	"chain-lightning": {
		element: "lightning",
		rank: "advanced",
		improvements: [
			{ level: 5, effect: "stun" },
			{ level: 10, effect: "reach" },
			{ level: 20, effect: "mana" },
		],
	},
	storm: {
		element: "lightning",
		rank: "superior",
		improvements: [
			{ level: 5, effect: "stun" },
			{ level: 10, effect: "push" },
			{ level: 20, effect: "area" },
			{ level: 35, effect: "multiply" },
		],
	},
	gust: {
		element: "wind",
		rank: "basic",
		improvements: [
			{ level: 5, effect: "push" },
			{ level: 10, effect: "pierce" },
		],
	},
	whirlwind: {
		element: "wind",
		rank: "advanced",
		improvements: [
			{ level: 5, effect: "slow" },
			{ level: 10, effect: "reach" },
			{ level: 20, effect: "chase" },
		],
	},
	hurricane: {
		element: "wind",
		rank: "superior",
		improvements: [
			{ level: 5, effect: "push" },
			{ level: 10, effect: "stun" },
			{ level: 20, effect: "mana" },
			{ level: 35, effect: "multiply" },
		],
	},
	rock: {
		element: "earth",
		rank: "basic",
		improvements: [
			{ level: 5, effect: "stun" },
			{ level: 10, effect: "explode" },
		],
	},
	spikes: {
		element: "earth",
		rank: "advanced",
		improvements: [
			{ level: 5, effect: "slow" },
			{ level: 10, effect: "reach" },
			{ level: 20, effect: "push" },
		],
	},
	golem: {
		element: "earth",
		rank: "superior",
		improvements: [
			{ level: 5, effect: "push" },
			{ level: 10, effect: "stun" },
			{ level: 20, effect: "area" },
			{ level: 35, effect: "explode" },
		],
	},
	"ray-of-light": {
		element: "light",
		rank: "basic",
		improvements: [
			{ level: 5, effect: "stun" },
			{ level: 10, effect: "bounce" },
		],
	},
	sanctuary: {
		element: "light",
		rank: "advanced",
		improvements: [
			{ level: 5, effect: "stamina" },
			{ level: 10, effect: "reach" },
			{ level: 20, effect: "mana" },
		],
	},
	healing: {
		element: "light",
		rank: "superior",
		improvements: [
			{ level: 5, effect: "stun" },
			{ level: 10, effect: "reach" },
			{ level: 20, effect: "stamina" },
			{ level: 35, effect: "multiply" },
		],
	},
	"venom-dart": {
		element: "darkness",
		rank: "basic",
		innate: ["poison"],
		improvements: [
			{ level: 5, effect: "slow" },
			{ level: 10, effect: "multiply" },
		],
	},
	mist: {
		element: "darkness",
		rank: "advanced",
		innate: ["poison"],
		improvements: [
			{ level: 5, effect: "slow" },
			{ level: 10, effect: "reach" },
			{ level: 20, effect: "chase" },
		],
	},
	eclipse: {
		element: "darkness",
		rank: "superior",
		improvements: [
			{ level: 5, effect: "slow" },
			{ level: 10, effect: "poison" },
			{ level: 20, effect: "stamina" },
			{ level: 35, effect: "explode" },
		],
	},
	"skeleton-warrior": {
		element: "necromancy",
		rank: "basic",
		improvements: [
			{ level: 5, effect: "push" },
			{ level: 10, effect: "pierce" },
		],
	},
	"skeleton-guard": {
		element: "necromancy",
		rank: "advanced",
		improvements: [
			{ level: 5, effect: "stun" },
			{ level: 10, effect: "endure" },
			{ level: 20, effect: "reflect" },
		],
	},
	"skeleton-mage": {
		element: "necromancy",
		rank: "superior",
		improvements: [
			{ level: 5, effect: "poison" },
			{ level: 10, effect: "multiply" },
			{ level: 20, effect: "explode" },
			{ level: 35, effect: "chase" },
		],
	},
};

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
 * The numbers of a spell at a level: they move evenly up to the last effect, and from there only the
 * damage grows, by less with each level.
 */
export function statsAt(spell: SpellId, level: number): SpellStats {
	let { cooldown, mana, power } = SPELL_NUMBERS[spell];
	let last = lastLevelOf(spell);
	let share = Math.min(1, (level - 1) / (last - 1));
	/** Where a number is on its way to the last effect. */
	function grown({ from, to }: Growth): number {
		return from + (to - from) * share;
	}
	let past = 1 + PAST_LAST.gain * Math.log1p(Math.max(0, level - last) / PAST_LAST.pace);
	return { power: grown(power) * past, mana: grown(mana), cooldown: grown(cooldown) };
}

/**
 * The mana a spell takes from a character whose full bar has `full` points. A basic attack spell takes more
 * from a bigger bar, so nobody lives on the cheapest spells alone; the rest and the ones that call an ally
 * cost the same to everyone.
 */
export function costAt(spell: SpellId, level: number, full: number): number {
	let { mana } = statsAt(spell, level);
	if (SPELLBOOK[spell].rank !== "basic" || calledBy(spell) !== null) return mana;
	return mana * (1 + DEEP_BAR.each * Math.max(0, full / MANA.full - 1));
}
