/**
 * The Magma Snail: its shell is always between it and whoever it faces, and the ground burns behind it for a
 * moment. It turns slowly, and is stunned when its spin ends against a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** What its slime leaves on the floor: how far apart, how wide, its warning and how long it burns, and its share of the snail's power. */
export const SLIME = { apart: 11, radius: 8, lands: 0.3, lasts: 1.6, power: 0.3, burn: 1 } as const;

/** The Magma Snail. */
export const MAGMA_SNAIL = defineMonster({
	species: {
		role: "armored",
		stratum: "forge",
		manner: "approach",
		speed: 26,
		sight: 124,
		power: 1.3,
		protection: 1.1,
		life: 1,
		shield: 1,
		turn: { shielded: 0.95, bare: 0.45 },
		patience: { base: 0.25, each: 0.2 },
		moves: [
			{
				id: "magma-spin",
				kind: "run",
				windup: 0.75,
				rest: 1.1,
				cost: 38,
				range: { from: 28, to: 104 },
				time: 0.75,
				speed: 185,
				touch: 14,
				stun: 1.5,
				effects: { burn: 1.5 },
				trail: { kind: "fire", lasts: 1.4, radius: 8 },
			},
			{
				id: "magma-gush",
				kind: "slam",
				mark: "fire",
				at: "self",
				windup: 0.8,
				rest: 1.2,
				cost: 36,
				range: { from: 0, to: 28 },
				radius: 31,
				effects: { burn: 1.5 },
			},
		],
	},
	nature: { weak: "water", resists: ["slash", "fire"] },
	spoils: { part: "hide" },
	named: "crawlers",
	missions: ["reaping", "giant", "anvil", "champion", "omen"],
	avoids: ["embers", "shadow"],
});
