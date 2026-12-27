/**
 * The Giant Toad: its warts stop what comes at its front. It pulls the character in with its tongue, and then jumps
 * on them, so the way out is to the side of the tongue and around its slow turns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Giant Toad. */
export const TOAD = defineMonster({
	species: {
		role: "armored",
		stratum: "forest",
		manner: "approach",
		speed: 30,
		sight: 130,
		power: 1.9,
		protection: 1.5,
		life: 1,
		shield: 1.1,
		turn: { shielded: 0.75, bare: 0.3 },
		patience: { base: 0.35, each: 0.3 },
		moves: [
			{
				id: "toad-tongue",
				kind: "sweep",
				windup: 0.7,
				rest: 1,
				cost: 26,
				range: { from: 36, to: 92 },
				reach: 96,
				arc: 0.16,
				time: 0.26,
				power: 0.5,
				cooldown: 2.6,
				effects: { drag: 52 },
				next: "toad-hop",
			},
			{
				id: "toad-hop",
				kind: "run",
				windup: 0.6,
				rest: 1.35,
				cost: 34,
				range: { from: 0, to: 62 },
				time: 0.36,
				speed: 165,
				touch: 15,
			},
		],
	},
	nature: { weak: "lightning", resists: ["blunt", "darkness"] },
	spoils: { part: "hide" },
	named: "beasts",
	missions: ["giant", "anvil", "omen"],
	avoids: ["shadow", "embers"],
});
