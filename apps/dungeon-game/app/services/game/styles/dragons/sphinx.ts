/**
 * The Sphinx: a riddle made of three signs. Two of them are the same and the third is another one: that is the place
 * where nothing happens when its paw comes down and the floor of the whole room shakes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../../types";

import { defineMonster } from "../monster";

/** The sphinx, as every list of species reads it. */
export const SPHINX = defineMonster({
	species: {
		role: "rusher",
		stratum: "ruins",
		manner: "approach",
		speed: 26,
		sight: 180,
		power: 1.9,
		protection: 1.7,
		life: 2,
		grace: 7,
		commits: true,
		patience: { base: 0.6, each: 0.3 },
		moves: [
			{
				id: "sphinx-riddle",
				kind: "slam",
				mark: "slam",
				at: "self",
				windup: 2.1,
				rest: 2,
				cost: 48,
				range: { from: 0, to: 190 },
				radius: 20,
				cooldown: 7,
				blind: true,
			},
			{
				id: "sphinx-paw",
				kind: "slam",
				mark: "rubble",
				at: "hero",
				windup: 0.8,
				rest: 1.2,
				cost: 32,
				range: { from: 0, to: 44 },
				radius: 20,
				effects: { stun: 0.2 },
			},
		],
	},
	nature: { weak: "darkness", resists: ["light", "slash"] },
	spoils: { part: "bone" },
	named: "stones",
	roams: "abyss",
});

/**
 * Its riddle: how far from it and from each other the signs are, the size of each, and how far the shake of the floor
 * runs, the seconds it takes and the share of the power of the sphinx it lands with.
 */
export const RIDDLE = {
	apart: 58,
	sign: 19,
	ring: { kind: "slam", radius: 210, time: 0.9, power: 1 },
	stays: 1,
} as const;

/** A riddle on the floor: its signs, and the number of the one that is safe. */
export interface Riddle {
	signs: ReadonlyArray<Vector>;
	safe: number;
	/** Seconds since it was asked, and the ones it goes on for. */
	time: number;
	lasts: number;
}

/** The riddle each sphinx is asking. */
const ASKED = new WeakMap<Foe, Riddle>();

/** The riddle a sphinx is asking now, or null. */
export function riddleOf(foe: Foe): Riddle | null {
	return ASKED.get(foe) ?? null;
}

/** Asks a riddle, or forgets the one that was asked. */
export function ask(foe: Foe, riddle: Riddle | null): void {
	if (riddle === null) ASKED.delete(foe);
	else ASKED.set(foe, riddle);
}

/** Whether a point is on the safe sign of a sphinx. */
export function isAnswered(foe: Foe, { x, y }: Vector): boolean {
	let riddle = riddleOf(foe);
	let sign = riddle?.signs[riddle.safe];
	return sign !== undefined && Math.hypot(sign.x - x, sign.y - y) <= RIDDLE.sign;
}
