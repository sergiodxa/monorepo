/**
 * What each god gives whoever chooses them: the attribute that grows faster at the statue, and the
 * blessing in a fight, stronger or weaker by the offerings made on the road. Without a god every number
 * is the plain one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Attribute, Attributes } from "./progress";
import type { GodId, Progress } from "./types";

import { AFFINITY, HURT, KAGUTSUCHI, NEITH, PARRY, TYR } from "./balance";
import { masteryOf } from "./growth/layers";
import { favorOf } from "./world/memory";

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
