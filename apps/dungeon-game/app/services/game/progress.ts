/**
 * The character's five attributes: how experience is earned while fighting, how the statue applies it,
 * the letter the player reads instead of a number, and what each attribute changes in a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LIMITS } from "./growth/balance";

/** The attributes, in the order the statue reads them. */
export const ATTRIBUTES = ["strength", "endurance", "dexterity", "agility", "magic"] as const;

/** One of the five attributes. */
export type Attribute = (typeof ATTRIBUTES)[number];

/** A score or an amount of experience for each attribute. */
export type Attributes = Record<Attribute, number>;

/** The highest score of a level. */
export const MAX_SCORE = 999;

/** One letter for every hundred points. */
const LETTERS = ["I", "H", "G", "F", "E", "D", "C", "B", "A", "S"] as const;

/** Every attribute at zero, as a new character starts. */
export function noAttributes(): Attributes {
	return { strength: 0, endurance: 0, dexterity: 0, agility: 0, magic: 0 };
}

/** The letter shown for a score, from I to S. */
export function letterFor(score: number): string {
	let index = Math.min(LETTERS.length - 1, Math.max(0, Math.floor(score / 100)));
	return LETTERS[index]!;
}

/**
 * Adds pending experience to the scores. A higher score grows more slowly, and none passes the
 * highest of the level.
 */
export function applyExperience(attributes: Attributes, pending: Attributes): Attributes {
	let next = { ...attributes };
	for (let name of ATTRIBUTES) {
		let gained = pending[name] * (1 - attributes[name] / (MAX_SCORE + 1));
		next[name] = Math.min(MAX_SCORE, Math.round(attributes[name] + gained));
	}
	return next;
}

/** Whether any experience is waiting for the statue. */
export function hasExperience(pending: Attributes): boolean {
	return ATTRIBUTES.some((name) => pending[name] >= 1);
}

/** What the attributes change in a fight. */
export interface Effects {
	/** Points in a full stamina bar. */
	stamina: number;
	/** Multiplies the power of the weapon held; by itself, that of a long sword. */
	power: number;
	/** Multiplies what every action costs. */
	cost: number;
	/** Multiplies how fast stamina returns. */
	recovery: number;
	/** Multiplies movement and the roll. */
	speed: number;
	/** Multiplies the length of the roll. */
	roll: number;
	/** Multiplies what a roll costs, besides {@link Effects.cost}. */
	rollCost: number;
}

/** What each point of strength adds to the power of a weapon, and of magic to a spell's. */
export function powerFrom(points: number): number {
	return 1 + points / 600;
}

/**
 * An effect that keeps growing past the first level without ever reaching its limit. Up to the highest
 * score it follows the line exactly, and from there each doubling of the points brings it closer.
 */
export function tapered(points: number, line: (points: number) => number, limit: number): number {
	if (points <= MAX_SCORE) return line(points);
	let top = line(MAX_SCORE);
	let room = limit - top;
	let step = (top - line(0)) * Math.log(points / MAX_SCORE);
	return top + room * (1 - Math.exp(-step / room));
}

/**
 * Turns points into their effects; at zero every multiplier is one. Points are the scores of the first
 * level, or all the layers added up after it, where only the power grows without a limit.
 */
export function effectsOf({ agility, endurance, strength }: Attributes): Effects {
	return {
		stamina: tapered(strength, (points) => 100 + points * 0.08, LIMITS.stamina),
		power: powerFrom(strength),
		cost: tapered(endurance, (points) => 1 - points / 2500, LIMITS.cost),
		recovery: tapered(endurance, (points) => 1 + points / 1200, LIMITS.recovery),
		speed: tapered(agility, (points) => 1 + points / 5000, LIMITS.speed),
		roll: 1,
		rollCost: 1,
	};
}
