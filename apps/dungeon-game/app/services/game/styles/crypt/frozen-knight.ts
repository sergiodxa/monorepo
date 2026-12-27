/**
 * The Frozen Knight: a guard of the old kings under a shell of ice, which is his shield. From time to time he stands
 * still and waits, and answers at once whatever comes at him from the front. A hammer or fire cracks his ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The knight, as every list of species reads him. */
export const FROZEN_KNIGHT = defineMonster({
	species: {
		role: "armored",
		stratum: "frozen",
		manner: "approach",
		speed: 33,
		sight: 124,
		power: 1.8,
		protection: 1.6,
		life: 1,
		shield: 1.2,
		turn: { shielded: 0.75, bare: 0.25 },
		patience: { base: 0.3, each: 0.2 },
		moves: [
			{
				id: "iced-cut",
				kind: "sweep",
				windup: 0.62,
				rest: 1.05,
				cost: 32,
				range: { from: 0, to: 50 },
				reach: 36,
				arc: 1.1,
				time: 0.24,
				step: 90,
			},
			{
				id: "cold-guard",
				kind: "poise",
				windup: 0.4,
				rest: 0.7,
				cost: 18,
				range: { from: 0, to: 70 },
				time: 1.3,
				answer: "cold-answer",
				cooldown: 4.5,
			},
			{
				id: "cold-answer",
				kind: "sweep",
				windup: 0.32,
				rest: 1.2,
				cost: 20,
				range: { from: 0, to: 60 },
				reach: 38,
				arc: 1.1,
				time: 0.2,
				step: 130,
				follow: true,
			},
		],
	},
	nature: { weak: "fire", resists: ["ice", "pierce"] },
	spoils: { part: "bone", arms: [{ type: "weapon", weapon: "long-sword" }, { type: "shield" }] },
	named: "folk",
	isUndead: true,
	missions: ["giant", "anvil", "omen", "champion"],
});

/** What cracks his ice, how much of it each blow takes, and the seconds he is left open when he was waiting. */
export const CRACKS = { by: ["blunt", "fire"], share: 0.45, open: 1.1 } as const;
