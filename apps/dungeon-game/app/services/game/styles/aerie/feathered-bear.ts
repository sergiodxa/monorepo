/**
 * The feathered bear: its head goes all the way around, so there is no back to take it from. Its feathers hold
 * like a shield until enough blows go through them, or until it runs into a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The feathered bear. */
export const FEATHERED_BEAR = defineMonster({
	species: {
		role: "armored",
		stratum: "forest",
		manner: "approach",
		speed: 32,
		sight: 128,
		power: 1.9,
		protection: 1.3,
		life: 1,
		shield: 0.8,
		turn: { shielded: 0, bare: 0 },
		patience: { base: 0.35, each: 0.35 },
		moves: [
			{
				id: "bear-paws",
				kind: "sweep",
				windup: 0.7,
				rest: 1.2,
				cost: 34,
				range: { from: 0, to: 38 },
				reach: 40,
				arc: 1.2,
				time: 0.22,
				step: 40,
			},
			{
				id: "bear-run",
				kind: "run",
				windup: 0.55,
				rest: 1.1,
				cost: 38,
				range: { from: 48, to: 130 },
				time: 0.85,
				speed: 185,
				touch: 14,
				stun: 1.3,
				cooldown: 2.4,
			},
		],
	},
	nature: { weak: "lightning", resists: ["ice", "darkness"] },
	spoils: { part: "hide" },
	named: "beasts",
	missions: ["giant", "anvil", "omen", "champion"],
	avoids: ["shadow"],
});
