/**
 * The cactus: one more plant until somebody walks by. It lets go of all its spines at once, all around, and has
 * none left for a good while.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** How many spines leave it at once: an odd number, so one of them goes straight at whoever woke it. */
const SPINES = 13;

/** The cactus. */
export const CACTUS = defineMonster({
	species: {
		role: "ambusher",
		stratum: "forest",
		manner: "approach",
		speed: 26,
		sight: 128,
		power: 1.15,
		protection: 1.1,
		life: 1,
		patience: { base: 0.3, each: 0.4 },
		hides: true,
		moves: [
			{
				id: "cactus-spines",
				kind: "shoot",
				shot: "spine",
				windup: 0.7,
				rest: 2.2,
				cost: 40,
				range: { from: 0, to: 118 },
				speed: 135,
				count: SPINES,
				spread: (Math.PI * 2) / SPINES,
			},
		],
	},
	nature: { weak: "slash", resists: ["pierce", "earth"] },
	spoils: { part: "hide" },
	named: "crawlers",
	avoids: ["shadow"],
});
