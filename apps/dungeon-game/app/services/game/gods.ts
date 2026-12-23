/**
 * What each god gives whoever chooses them: the attribute that grows faster at the statue, and the
 * blessing in a fight. Without a god every number is the plain one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Attribute, Attributes } from "./progress";
import type { GodId, Progress } from "./types";

import { AFFINITY, HURT, KAGUTSUCHI, NEITH, PARRY, TYR } from "./balance";

/** A hit no god adds anything to. */
export const PLAIN_HIT: Readonly<Ambush> = { power: 1, bite: 0, stun: HURT.foe };

/** The attribute each god makes grow faster. */
export const GOD_ATTRIBUTES: Readonly<Record<GodId, Attribute>> = {
	tyr: "strength",
	neith: "dexterity",
	kagutsuchi: "magic",
};

/** The experience the prayer applies, with more of the attribute the god favors. */
export function favored(pending: Attributes, god: GodId | null): Attributes {
	if (god === null) return pending;
	let attribute = GOD_ATTRIBUTES[god];
	return { ...pending, [attribute]: pending[attribute] * AFFINITY };
}

/** How hard a well-timed block gives a hit back, before strength, and the life it takes. */
export function parryOf({ god }: Progress): { power: number; bite: number } {
	if (god !== "tyr") return { power: PARRY.power, bite: 1 };
	return { power: PARRY.power * TYR.power, bite: TYR.bite };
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
export function ambushOf({ attributes, god }: Progress): Ambush {
	if (god !== "neith") return PLAIN_HIT;
	let hundreds = attributes.dexterity / 100;
	return {
		power: 1 + NEITH.power.base + NEITH.power.perHundred * hundreds,
		bite: NEITH.bite.base + NEITH.bite.perHundred * hundreds,
		stun: NEITH.stun.base + NEITH.stun.perHundred * hundreds,
	};
}

/** The life and the condition of its armor a burning foe loses each second. */
export function burnOf({ attributes }: Progress): { life: number; armor: number } {
	let grown = 1 + (KAGUTSUCHI.perHundred * attributes.magic) / 100;
	return { life: KAGUTSUCHI.life * grown, armor: KAGUTSUCHI.armor * grown };
}
