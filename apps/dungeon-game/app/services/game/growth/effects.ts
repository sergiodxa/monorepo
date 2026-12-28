/**
 * What the character's layers and skills change in a fight, all together. Some of it depends on the
 * moment, such as being wounded, and some on the blow, so each has its own question to ask.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Attributes, Effects } from "../progress";

import { ATTRIBUTES, effectsOf as effectsOfPoints } from "../progress";

import type { Skill, SkillId } from "./skills";
import type { GrowthProgress, Trip, UniqueSkill } from "./types";

import { BLOWS, SURROUNDED, UNIQUES } from "./balance";
import { worthOf } from "./layers";
import { hasSkill, SKILLS } from "./skills";

/**
 * What the skills change besides the plain effects. Each multiplies something and is 1 without skills,
 * except the ones that say they add, which are 0.
 */
export interface Knobs extends Effects {
	/** Multiplies the full mana, besides what magic gives. */
	mana: number;
	/** Multiplies how fast mana returns. */
	manaRecovery: number;
	/** Multiplies the power of every spell, besides what magic gives. */
	spellPower: number;
	/** Multiplies how long a chant takes. */
	chant: number;
	/** Multiplies how fast a weapon's hits play. */
	swing: number;
	/** Multiplies how fast a bow is drawn. */
	draw: number;
	/** Multiplies how long a potion takes to drink. */
	drink: number;
	/** Multiplies what running costs, besides `cost`. */
	runCost: number;
	/** Multiplies what a block costs, besides `cost`. */
	guardCost: number;
	/** Multiplies what blocking a strong foe or a boss costs, besides the others. */
	strongGuardCost: number;
	/** Multiplies the seconds without control after a hit. */
	stagger: number;
	/** Multiplies how fast weapons wear. */
	weaponWear: number;
	/** Multiplies how fast armor and shields wear. */
	armorWear: number;
	/** Multiplies the window of a well-timed block. */
	parry: number;
	/** Adds stamina after a well-timed block. */
	parryStamina: number;
	/** Multiplies how far away foes hear the character. */
	noise: number;
	/** Multiplies how far the character's light reaches. */
	light: number;
	/** Adds wounds treated at a camp. */
	camp: number;
	/** Adds places for potions of any kind on the belt. */
	beltPotions: number;
	/** Multiplies the experience earned. */
	learning: number;
}

/** Everything the character's growth changes. */
export interface GrowthEffects extends Knobs {
	/** The chance that a spell is cast twice, or 0. */
	echo: number;
	/** The seconds a foe the character rolls through is left open, or 0. */
	voidStep: number;
}

/** What is going on around the character. */
export interface Moment {
	wounds: number;
	/** The foes awake within the reach of {@link SURROUNDED}. */
	near: number;
}

/** A character with no wounds and nobody around. */
export const CALM: Readonly<Moment> = { wounds: 0, near: 0 };

/** The knobs that start at zero and add up. */
const ADDED: ReadonlySet<keyof Knobs> = new Set<keyof Knobs>([
	"parryStamina",
	"camp",
	"beltPotions",
]);

/** Applies what a skill changes to effects still being put together. */
function turn(effects: GrowthEffects, changes: Partial<Knobs> = {}): void {
	for (let [name, amount] of Object.entries(changes) as [keyof Knobs, number][]) {
		if (ADDED.has(name)) effects[name] += amount;
		else effects[name] *= amount;
	}
}

/** Whether a skill of the character's is a normal one. */
function isNormal(skill: SkillId | UniqueSkill): skill is SkillId {
	return skill in SKILLS;
}

/** The effects from the ground up, for the two things of a moment that skills look at. */
function gather(
	growth: GrowthProgress,
	attributes: Attributes,
	{ isSurrounded, isWounded }: { isSurrounded: boolean; isWounded: boolean },
): GrowthEffects {
	let effects: GrowthEffects = {
		...effectsOfPoints(worthOf(growth, attributes)),
		mana: 1,
		manaRecovery: 1,
		spellPower: 1,
		chant: 1,
		swing: 1,
		draw: 1,
		drink: 1,
		runCost: 1,
		guardCost: 1,
		strongGuardCost: 1,
		stagger: 1,
		weaponWear: 1,
		armorWear: 1,
		parry: 1,
		parryStamina: 0,
		noise: 1,
		light: 1,
		camp: 0,
		beltPotions: 0,
		learning: 1,
		echo: hasSkill(growth, "echo") ? UNIQUES.echo : 0,
		voidStep: hasSkill(growth, "void-step") ? UNIQUES.voidStep : 0,
	};
	for (let { skill } of growth.skills) {
		if (!isNormal(skill)) continue;
		let { always, surrounded, wounded }: Skill = SKILLS[skill];
		turn(effects, always);
		if (isWounded) turn(effects, wounded);
		if (isSurrounded) turn(effects, surrounded);
	}
	return effects;
}

/** The last effects worked out, with what they came from. */
let last: { from: unknown[]; effects: Readonly<GrowthEffects> } | null = null;

/** Whether two lists hold the same values in the same order. */
function isSame(one: ReadonlyArray<unknown>, other: ReadonlyArray<unknown>): boolean {
	if (one.length !== other.length) return false;
	for (let index = 0; index < one.length; index++) {
		if (one[index] !== other[index]) return false;
	}
	return true;
}

/**
 * The effects of every layer and skill together, before the weight of the armor. On the first level and
 * without skills, the plain effects are exactly what the scores alone give. A fight reads them many
 * times a step, so the same values get the same object back, and a change made in place counts.
 */
export function effectsOf(
	growth: GrowthProgress,
	attributes: Attributes,
	{ near, wounds }: Moment = CALM,
): Readonly<GrowthEffects> {
	let isWounded = wounds > 0;
	let isSurrounded = near >= SURROUNDED.foes;
	let from: unknown[] = [isWounded, isSurrounded];
	for (let scores of [attributes, ...growth.layers]) {
		for (let name of ATTRIBUTES) from.push(scores[name]);
	}
	for (let { skill } of growth.skills) from.push(skill);
	if (last !== null && isSame(last.from, from)) return last.effects;
	let effects = Object.freeze(gather(growth, attributes, { isSurrounded, isWounded }));
	last = { from, effects };
	return effects;
}

/** A blow about to land on a foe. */
export interface Blow {
	with: "melee" | "bow" | "spell";
	/** Foes awake near the character, the target included. */
	near: number;
	/** Hits that connected in a row before this one. */
	combo: number;
	/** Whether it is the hit that ends the weapon's chain. */
	isFinisher: boolean;
	/** Whether the foe has not noticed the character. */
	isUnseen: boolean;
	/** Whether the foe is a strong one or a boss. */
	isStronger: boolean;
	/** Seconds since a roll that something passed through, or null without a recent one. */
	sinceDodge: number | null;
	/** Seconds a full charge was held standing still; 0 for any other hit. */
	held: number;
}

/**
 * What the skills multiply a blow's power by, on top of what the weapon or the spell already has, and whether it is a
 * critical one, which the page shows and sounds differently.
 */
export function strikeOf(
	growth: GrowthProgress,
	blow: Blow,
): { power: number; isCritical: boolean } {
	let { coldStart, finalCut, giantSlayer, manyHands, oath, riposte, trueFlight } = BLOWS;
	let has = (skill: SkillId | UniqueSkill) => hasSkill(growth, skill);
	let power = 1;
	let isCritical = false;
	if (has("final-cut") && blow.isFinisher && blow.combo >= finalCut.combo) {
		power *= finalCut.power;
		isCritical = true;
	}
	if (has("riposte") && blow.sinceDodge !== null && blow.sinceDodge <= riposte.seconds) {
		power *= riposte.power;
		isCritical = true;
	}
	if (has("many-hands")) {
		power *= 1 + manyHands.each * Math.min(manyHands.most, Math.max(0, blow.near - 1));
	}
	if (has("giant-slayer") && blow.isStronger) power *= giantSlayer;
	if (has("cold-start") && blow.isUnseen) power *= coldStart;
	if (has("true-flight") && blow.with === "bow") power *= trueFlight;
	if (has("oath")) power *= 1 + Math.min(oath.most, oath.perSecond * blow.held);
	return { power, isCritical };
}

/**
 * Last Flame, asked when a hit would make the character fall: the trip with it spent, when it saves
 * them, or null when it cannot. Whoever it saves stays badly wounded.
 */
export function lastFlame(growth: GrowthProgress, trip: Trip): Trip | null {
	if (!hasSkill(growth, "last-flame") || trip.isFlameSpent) return null;
	return { ...trip, isFlameSpent: true };
}
