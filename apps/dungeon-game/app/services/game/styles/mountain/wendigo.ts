/**
 * The wendigo: it stands up tall, breathes in and runs with its claws out. It grows larger, faster and stronger for as
 * long as nobody hits it, and any hit calms it down to what it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wendigo. */
export const WENDIGO = defineMonster({
	species: {
		role: "rusher",
		stratum: "frozen",
		manner: "approach",
		speed: 46,
		sight: 160,
		power: 1.5,
		protection: 0.9,
		life: 2,
		patience: { base: 0.4, each: 0.3 },
		moves: [
			{
				id: "wendigo-rush",
				kind: "run",
				windup: 0.6,
				rest: 1.1,
				cost: 34,
				range: { from: 0, to: 130 },
				time: 0.7,
				speed: 205,
				touch: 14,
			},
		],
	},
	nature: { weak: "fire", resists: ["ice", "darkness"] },
	spoils: { part: "bone" },
	named: "beasts",
	missions: ["upright", "champion", "giant", "omen"],
});

/**
 * The hunger of a wendigo: the seconds without a hit it takes to grow as much as it can, and what its walk, the power
 * of its blows and its size are multiplied by then.
 */
export const HUNGER = { grows: 14, faster: 1.6, harder: 1.5, larger: 1.3 } as const;
