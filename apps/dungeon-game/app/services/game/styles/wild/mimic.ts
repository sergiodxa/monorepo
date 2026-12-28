/**
 * The mimic: a chest until somebody is near enough to open it. It bites first, then leaps after whoever backs off,
 * and what it swallowed is better than what its floor gives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The mimic. */
export const MIMIC = defineMonster({
	species: {
		role: "ambusher",
		stratum: "caves",
		manner: "approach",
		speed: 50,
		sight: 120,
		power: 2,
		protection: 1.5,
		life: 2,
		patience: { base: 0.3, each: 0.3 },
		hides: true,
		moves: [
			{
				id: "chest-bite",
				kind: "run",
				windup: 0.5,
				rest: 0.9,
				cost: 30,
				range: { from: 0, to: 54 },
				time: 0.24,
				speed: 225,
			},
			{
				id: "pounce",
				kind: "run",
				windup: 0.55,
				rest: 1.2,
				cost: 38,
				range: { from: 54, to: 125 },
				time: 0.42,
				speed: 265,
				touch: 14,
			},
		],
	},
	nature: { weak: "fire", resists: ["slash", "earth"] },
	spoils: {},
	named: "beasts",
	roams: "anywhere",
	avoids: ["shadow", "embers"],
});

/**
 * Where a mimic waits: the first floor with any, the chance of each floor each day, and the space it leaves to the
 * tile a real chest would take and to whatever else is in the room, in pixels. It leaves a piece with this luck.
 */
export const MIMICS = { from: 3, chance: 0.2, chest: 40, apart: 40, luck: 1.7 } as const;
