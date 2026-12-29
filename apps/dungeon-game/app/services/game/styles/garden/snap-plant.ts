/**
 * The snap-plant: rooted where it grew, it waits closed among the leaves, throws a vine at whoever walks by and
 * drags them to its jaws. Out of the reach of the vine it can do nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The snap-plant. */
export const SNAP_PLANT = defineMonster({
	species: {
		role: "ambusher",
		stratum: "forest",
		manner: "still",
		speed: 0,
		sight: 132,
		power: 1.5,
		protection: 0.8,
		life: 1,
		patience: { base: 0.3, each: 0.4 },
		hides: true,
		moves: [
			{
				id: "snap-vine",
				kind: "sweep",
				windup: 0.7,
				rest: 1.1,
				cost: 28,
				range: { from: 38, to: 112 },
				reach: 116,
				arc: 0.14,
				time: 0.3,
				power: 0.45,
				cooldown: 2.8,
				effects: { drag: 64 },
				next: "snap-bite",
			},
			{
				id: "snap-bite",
				kind: "sweep",
				windup: 0.5,
				rest: 1.15,
				cost: 32,
				range: { from: 0, to: 40 },
				reach: 38,
				arc: 0.75,
				time: 0.18,
			},
		],
	},
	nature: { weak: "slash", resists: ["water", "earth"] },
	spoils: { part: "fang" },
	named: "crawlers",
	avoids: ["shadow", "embers"],
});
