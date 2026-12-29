/**
 * What each god gives whoever chooses them: the attribute that grows faster at the statue, and the
 * blessing in a fight, stronger or weaker by the offerings made on the road. Without a god every number
 * is the plain one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Attribute, Attributes } from "./progress";
import type { Foe, GodId, Hero, Progress } from "./types";

import {
	AFFINITY,
	ATHENA,
	CERNUNNOS,
	HECATE,
	HERMES,
	HADES,
	HEPHAESTUS,
	HURT,
	ILLAPA,
	KAGUTSUCHI,
	AMATERASU,
	LOKI,
	MORRIGAN,
	NEITH,
	ODIN,
	OGUN,
	PACHAMAMA,
	PARRY,
	POLLUX,
	POSEIDON,
	SHU,
	SKADI,
	THOR,
	TYR,
} from "./balance";
import { masteryOf } from "./growth/layers";
import { powerWith } from "./named/using";
import { favorOf } from "./world/memory";

/** A hit no god adds anything to. */
export const PLAIN_HIT: Readonly<Ambush> = { power: 1, bite: 0, stun: HURT.foe };

/** The attribute each god makes grow faster. */
export const GOD_ATTRIBUTES: Readonly<Record<GodId, Attribute>> = {
	tyr: "strength",
	neith: "dexterity",
	kagutsuchi: "magic",
	athena: "endurance",
	thor: "strength",
	hermes: "agility",
	pollux: "endurance",
	skadi: "agility",
	illapa: "magic",
	hecate: "magic",
	shu: "agility",
	pachamama: "endurance",
	amaterasu: "magic",
	morrigan: "dexterity",
	hades: "magic",
	ogun: "strength",
	cernunnos: "endurance",
	odin: "magic",
	loki: "agility",
	hephaestus: "strength",
	poseidon: "dexterity",
};

/** How hard the start with a god is for somebody new, from the easiest. */
export const LEVELS_OF_START = ["easy", "normal", "hard"] as const;

/** One of those levels. */
export type StartLevel = (typeof LEVELS_OF_START)[number];

/**
 * How hard the start with each god is, by how often the first trips end in a fall and how deep they get. The report of `levels`
 * in the balance script measures it.
 */
export const START_LEVELS: Readonly<Record<GodId, StartLevel>> = {
	tyr: "easy",
	neith: "normal",
	kagutsuchi: "normal",
	athena: "normal",
	thor: "easy",
	hermes: "normal",
	pollux: "normal",
	skadi: "hard",
	illapa: "easy",
	hecate: "easy",
	shu: "normal",
	pachamama: "normal",
	amaterasu: "normal",
	morrigan: "normal",
	hades: "hard",
	ogun: "normal",
	cernunnos: "normal",
	odin: "normal",
	loki: "hard",
	hephaestus: "hard",
	poseidon: "normal",
};

/** The experience the prayer applies, with more of the attribute the god favors. */
export function favored(pending: Attributes, god: GodId | null): Attributes {
	if (god === null) return pending;
	let attribute = GOD_ATTRIBUTES[god];
	return { ...pending, [attribute]: pending[attribute] * AFFINITY };
}

/** How hard a well-timed block gives a hit back, before strength, and the life it takes. */
export function parryOf({ god, world }: Progress): { power: number; bite: number } {
	let favor = favorOf(world, god, "tyr");
	return {
		power: PARRY.power * (1 + (TYR.power - 1) * favor),
		bite: 1 + (TYR.bite - 1) * favor,
	};
}

/** A hit on a foe that has not noticed the character. */
export interface Ambush {
	/** Multiplies the power of the hit. */
	power: number;
	/** The life it takes besides the sword's own. */
	bite: number;
	/** Seconds the foe is left open. */
	stun: number;
}

/** What a hit nobody saw coming gets from the god. */
export function ambushOf({ attributes, god, growth, world }: Progress): Ambush {
	let favor = favorOf(world, god, "neith");
	if (favor === 0) return PLAIN_HIT;
	let hundreds = masteryOf(growth, attributes).dexterity / 100;
	return {
		power: 1 + (NEITH.power.base + NEITH.power.perHundred * hundreds) * favor,
		bite: (NEITH.bite.base + NEITH.bite.perHundred * hundreds) * favor,
		stun: Math.max(HURT.foe, (NEITH.stun.base + NEITH.stun.perHundred * hundreds) * favor),
	};
}

/** Seconds a charged attack sets a foe on fire for, zero without the favor of the god of fire. */
export function flameOf({ god, world }: Progress): number {
	return KAGUTSUCHI.time * favorOf(world, god, "kagutsuchi");
}

/** The life and the condition of its armor a burning foe loses each second. */
export function burnOf({ attributes, growth }: Progress): { life: number; armor: number } {
	let grown = 1 + (KAGUTSUCHI.perHundred * masteryOf(growth, attributes).magic) / 100;
	return { life: KAGUTSUCHI.life * grown, armor: KAGUTSUCHI.armor * grown };
}

/** What holding their ground adds to the character's defense: what the armor stops, and what a block costs. */
export interface Ward {
	armor: number;
	guard: number;
}

/** The defense of whoever stands their ground with the favor of Athena, or null while nothing is added. */
export function wardOf({ god, world }: Progress, { firm = 0 }: Pick<Hero, "firm">): Ward | null {
	let favor = favorOf(world, god, "athena");
	if (favor === 0 || firm < ATHENA.after) return null;
	return {
		armor: 1 + (ATHENA.armor - 1) * favor,
		guard: Math.max(0.1, 1 - (1 - ATHENA.guard) * favor),
	};
}

/** Seconds a heavy hit leaves a foe stunned, zero without the favor of Thor. */
export function thunderOf({ god, world }: Progress): number {
	return THOR.stun * favorOf(world, god, "thor");
}

/** Seconds a roll through an attack leaves the next hit stronger, zero without the favor of Hermes. */
export function primeOf({ god, world }: Progress): number {
	return favorOf(world, god, "hermes") > 0 ? HERMES.time : 0;
}

/** What a hit gains from the gods who look at how things are as it lands: a power to multiply by, and life to add. */
export interface Edge {
	power: number;
	bite: number;
	/** Whether each of them had a part in it, for the page to show. */
	isSwift: boolean;
	isChilled: boolean;
	isDoomed: boolean;
	isHunted: boolean;
	isRuned: boolean;
	isTricked: boolean;
	isDrenched: boolean;
}

/** What goes on around a foe, which some gods look at. */
export interface Plight {
	/** Whether an animal of the character's is fighting it. */
	isHunted: boolean;
	/** Whether it has the mark of a rune that nobody has read yet. */
	isRuned: boolean;
	/** Whether it is busy with somebody else, or has lost sight of the character. */
	isTricked: boolean;
}

/** What the gods add to a hit of any kind, by the last roll of the character, and what the foe is going through. */
export function edgeOf(
	{ gear, god, world }: Progress,
	{ primed = 0 }: Pick<Hero, "primed">,
	{ poisoned, slowed, soaked }: Pick<Foe, "poisoned" | "slowed" | "soaked">,
	{ isHunted, isRuned, isTricked }: Plight,
): Edge {
	let swift = primed > 0 ? favorOf(world, god, "hermes") : 0;
	let cold = slowed > 0 ? favorOf(world, god, "skadi") : 0;
	let venom = poisoned > 0 ? favorOf(world, god, "morrigan") : 0;
	let pack = isHunted ? favorOf(world, god, "cernunnos") : 0;
	let mark = isRuned ? runesOf({ gear, god, world }) : 0;
	let trick = isTricked ? favorOf(world, god, "loki") : 0;
	let shares = [
		[HERMES, swift],
		[SKADI, cold],
		[MORRIGAN, venom],
		[CERNUNNOS, pack],
		[ODIN, mark],
		[LOKI, trick],
	] as const;
	return {
		power: shares.reduce((all, [{ power }, favor]) => all * (1 + power * favor), 1),
		bite: shares.reduce((all, [{ bite }, favor]) => all + bite * favor, 0),
		isSwift: swift > 0,
		isChilled: cold > 0,
		isDoomed: venom > 0,
		isHunted: pack > 0,
		isRuned: mark > 0,
		isTricked: trick > 0,
		isDrenched: soaked > 0 && favorOf(world, god, "poseidon") > 0,
	};
}

/** What Hephaestus does for an enchanted weapon: the share of its wear that is left, and what a fallen foe mends of it. */
export function forgeOf(
	{ god, world }: Progress,
	isEnchanted: boolean,
): { mends: number; wear: number } {
	let favor = isEnchanted ? favorOf(world, god, "hephaestus") : 0;
	return { mends: HEPHAESTUS.mends * favor, wear: Math.max(0, 1 - favor) };
}

/** Seconds the mark of a rune stays on the foe it reached, zero for whoever leaves none. */
export function markOf(progress: Progress): number {
	return runesOf(progress) > 0 ? ODIN.time : 0;
}

/** The favor the marks of the runes have: Odin's, or as much as his with the stone that writes them for anybody. */
function runesOf({ gear, god, world }: Pick<Progress, "gear" | "god" | "world">): number {
	let stone = powerWith(gear, "marksNear") === null ? 0 : 1;
	return Math.max(favorOf(world, god, "odin"), stone);
}

/** Seconds the ice of a spell slows a foe, zero without the favor of Skadi. */
export function frostOf({ god, world }: Progress): number {
	return SKADI.slow * favorOf(world, god, "skadi");
}

/** The stamina a hit returns after some others in a row, zero without the favor of Pollux. */
export function breathOf({ god, world }: Progress, hits: number): number {
	return hits < POLLUX.from ? 0 : POLLUX.stamina * favorOf(world, god, "pollux");
}

/** How many foes lightning jumps to with the favor of Illapa, and the share of itself it keeps. */
export function jumpsOf({ god, world }: Progress): { count: number; kept: number } {
	let favor = favorOf(world, god, "illapa");
	return { count: Math.ceil(ILLAPA.jumps * favor), kept: Math.min(1, ILLAPA.kept * favor) };
}

/** What a spell different from the one before it multiplies. */
export interface Weave {
	power: number;
	mana: number;
}

/** What changing spells is worth with the favor of Hecate, or null without it. */
export function weaveOf({ god, world }: Pick<Progress, "god" | "world">): Weave | null {
	let favor = favorOf(world, god, "hecate");
	if (favor === 0) return null;
	return { power: 1 + HECATE.power * favor, mana: Math.max(0.1, 1 - HECATE.saves * favor) };
}

/** Seconds a foe pushed against something solid is stunned, zero without the favor of Shu. */
export function slamOf({ god, world }: Progress): number {
	return SHU.stun * favorOf(world, god, "shu");
}

/** Seconds a blocked hit keeps the next earth spell waiting to be stronger, zero without Pachamama's favor. */
export function rootOf({ god, world }: Progress): number {
	return favorOf(world, god, "pachamama") > 0 ? PACHAMAMA.time : 0;
}

/** What an earth spell gains after a blocked hit with the favor of Pachamama. */
export function sproutOf({ god, world }: Progress): { power: number; bite: number } {
	let favor = favorOf(world, god, "pachamama");
	return { power: 1 + PACHAMAMA.power * favor, bite: PACHAMAMA.bite * favor };
}

/** The stamina and the mana a foe beaten with light returns, zero without the favor of Amaterasu. */
export function dawnOf({ god, world }: Progress): { stamina: number; mana: number } {
	let favor = favorOf(world, god, "amaterasu");
	return { stamina: AMATERASU.stamina * favor, mana: AMATERASU.mana * favor };
}

/** The mana a hit on a soaked foe returns, zero without the favor of Poseidon. */
export function tideOf({ god, world }: Progress): number {
	return POSEIDON.mana * favorOf(world, god, "poseidon");
}

/** The share of its life an ally gets back when a foe falls near it, zero without the favor of Hades. */
export function harvestOf({ god, world }: Progress): number {
	return HADES.heals * favorOf(world, god, "hades");
}

/** What the foes that one swing reaches add to each of its hits. */
export interface Reaping {
	power: number;
	bite: number;
}

/** What a swing that has reached some foes gains with the favor of Ogún, or null when it gains nothing. */
export function reapingOf({ god, world }: Progress, reached: number): Reaping | null {
	let others = Math.min(OGUN.most, reached - 1) * favorOf(world, god, "ogun");
	if (others <= 0) return null;
	return { power: 1 + OGUN.power * others, bite: OGUN.bite * others };
}
