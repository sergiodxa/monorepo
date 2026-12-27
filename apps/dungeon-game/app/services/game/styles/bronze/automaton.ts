/**
 * The Automaton: three blows, always the same and with the same time between them, and then it stops to wind
 * itself up. The key that moves it is on its back, which is where it hurts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** Its three blows, in the only order it knows. */
export const RHYTHM = ["gear-one", "gear-two", "gear-three"] as const;

/** What a blow to its key does while it winds itself up: the power it is multiplied by, and the seconds it stops for. */
export const KEY = { power: 1.6, stun: 0.6, back: 0.35 } as const;

/** The Automaton. */
export const AUTOMATON = defineMonster({
	species: {
		role: "armored",
		stratum: "forge",
		manner: "approach",
		speed: 32,
		sight: 124,
		power: 2,
		protection: 1.4,
		life: 1,
		shield: 1,
		turn: { shielded: 0.8, bare: 0.4 },
		patience: { base: 0.25, each: 0.2 },
		moves: [
			{
				id: "gear-one",
				kind: "sweep",
				windup: 0.6,
				rest: 0.9,
				cost: 24,
				range: { from: 0, to: 44 },
				power: 0.8,
				reach: 34,
				arc: 1,
				time: 0.2,
				step: 90,
			},
			{
				id: "gear-two",
				kind: "sweep",
				windup: 0.45,
				rest: 0.9,
				cost: 24,
				range: { from: 0, to: 44 },
				power: 0.8,
				reach: 34,
				arc: 1,
				time: 0.2,
				step: 90,
				follow: true,
			},
			{
				id: "gear-three",
				kind: "slam",
				mark: "slam",
				at: "self",
				windup: 0.8,
				rest: 1.4,
				cost: 32,
				range: { from: 0, to: 30 },
				radius: 36,
				follow: true,
			},
		],
	},
	nature: { weak: "lightning", resists: ["slash", "fire"] },
	spoils: { arms: [{ type: "weapon", weapon: "hammer" }] },
	named: "stones",
	missions: ["giant", "anvil", "champion", "omen"],
	avoids: ["frenzy", "shadow"],
});
