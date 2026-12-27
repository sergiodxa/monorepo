/**
 * The Bull Devotee: a follower of the Minotaur behind a mask and a plate of bronze, with an axe of two edges.
 * It sweeps wide, and when somebody is still there it brings the axe down on them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Bull Devotee. */
export const BULL_DEVOTEE = defineMonster({
	species: {
		role: "armored",
		stratum: "caves",
		manner: "approach",
		speed: 33,
		sight: 130,
		power: 1.7,
		protection: 1,
		life: 1,
		shield: 0.9,
		turn: { shielded: 0.7, bare: 0.35 },
		patience: { base: 0.35, each: 0.35 },
		moves: [
			{
				id: "labrys-sweep",
				kind: "sweep",
				windup: 0.66,
				rest: 0.95,
				cost: 34,
				range: { from: 0, to: 44 },
				reach: 42,
				arc: 1.6,
				time: 0.26,
				step: 50,
				next: "labrys-fall",
			},
			{
				id: "labrys-fall",
				kind: "sweep",
				windup: 0.62,
				rest: 1.5,
				cost: 34,
				range: { from: 0, to: 56 },
				reach: 46,
				arc: 0.42,
				time: 0.18,
				step: 90,
				power: 1.35,
				effects: { stun: 0.2 },
				follow: true,
			},
		],
	},
	nature: { weak: "lightning", resists: ["slash", "darkness"] },
	spoils: { part: "ear", arms: [{ type: "weapon", weapon: "heavy-sword" }] },
	named: "folk",
	avoids: ["shadow"],
});
