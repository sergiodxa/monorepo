/**
 * The Berserker: a warrior under the skin of a wolf, who gets faster with each wound and with each foe that falls
 * near, so the order in which a group falls matters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The berserker, as every list of species reads them. */
export const BERSERKER = defineMonster({
	species: {
		role: "rusher",
		stratum: "frozen",
		manner: "approach",
		speed: 56,
		sight: 134,
		power: 1.6,
		protection: 0.8,
		life: 2,
		patience: { base: 0.35, each: 0.35 },
		moves: [
			{
				id: "berserk-axe",
				kind: "sweep",
				windup: 0.58,
				rest: 1,
				cost: 28,
				range: { from: 0, to: 46 },
				reach: 32,
				arc: 1.2,
				time: 0.22,
				step: 110,
				next: "berserk-again",
			},
			{
				id: "berserk-again",
				kind: "sweep",
				windup: 0.42,
				rest: 1.2,
				cost: 26,
				range: { from: 0, to: 60 },
				reach: 32,
				arc: 1.2,
				time: 0.22,
				step: 120,
				follow: true,
			},
		],
	},
	nature: { weak: "pierce", resists: ["blunt", "ice"] },
	spoils: { part: "hide", arms: [{ type: "weapon", weapon: "heavy-sword" }] },
	named: "folk",
	missions: ["upright", "champion", "reaping"],
	avoids: ["frenzy"],
});

/** The fury: how much faster each step of it makes them, how many there are, and how near the others fall. */
export const FURY = { faster: 0.16, most: 3, near: 110 } as const;
