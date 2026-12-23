/**
 * The character's five attributes: how experience is earned while fighting, how the statue applies it,
 * the letter the player reads instead of a number, and what each attribute changes in a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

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
	/** Multiplies the power of the sword. */
	power: number;
	/** Multiplies what every action costs. */
	cost: number;
	/** Multiplies how fast stamina returns. */
	recovery: number;
	/** Multiplies movement and the roll. */
	speed: number;
	/** Multiplies the length of the roll. */
	roll: number;
}

/** Turns scores into their effects; at zero every multiplier is one. */
export function effectsOf(attributes: Attributes): Effects {
	return {
		stamina: 100 + attributes.strength * 0.08,
		power: 1 + attributes.strength / 600,
		cost: 1 - attributes.endurance / 2500,
		recovery: 1 + attributes.endurance / 1200,
		speed: 1 + attributes.agility / 5000,
		roll: 1,
	};
}
