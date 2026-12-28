/**
 * The orc: it puts its shoulder to its shield and pushes, and the chop comes right behind whoever was thrown off
 * balance. The push is the one to dodge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The orc. */
export const ORC = defineMonster({
	species: {
		role: "armored",
		stratum: "caves",
		manner: "approach",
		speed: 42,
		sight: 128,
		power: 1.9,
		protection: 1.5,
		life: 1,
		shield: 1.1,
		turn: { shielded: 0.55, bare: 0.2 },
		patience: { base: 0.3, each: 0.35 },
		moves: [
			{
				id: "shove",
				kind: "run",
				windup: 0.5,
				rest: 0.9,
				cost: 22,
				range: { from: 0, to: 66 },
				time: 0.3,
				speed: 200,
				power: 0.55,
				effects: { push: 1.4 },
				next: "chop",
			},
			{
				id: "chop",
				kind: "sweep",
				windup: 0.5,
				rest: 1.15,
				cost: 26,
				range: { from: 0, to: 62 },
				reach: 34,
				arc: 1,
				time: 0.2,
				step: 130,
				follow: true,
			},
		],
	},
	nature: { weak: "lightning", resists: ["blunt", "fire"] },
	spoils: { part: "fang", arms: [{ type: "shield" }, { type: "weapon", weapon: "short-sword" }] },
	named: "folk",
});
