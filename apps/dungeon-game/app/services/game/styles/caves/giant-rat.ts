/**
 * The giant rat: old, scarred and sure of itself. It bites and bites again, and the small ones lose their fear while
 * it stands beside them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The giant rat. */
export const GIANT_RAT = defineMonster({
	species: {
		role: "rusher",
		stratum: "caves",
		manner: "circle",
		speed: 58,
		sight: 132,
		power: 1.4,
		protection: 0.7,
		life: 1,
		patience: { base: 0.35, each: 0.35 },
		moves: [
			{
				id: "rat-rush",
				kind: "run",
				windup: 0.5,
				rest: 1,
				cost: 28,
				range: { from: 0, to: 70 },
				time: 0.32,
				speed: 215,
				power: 0.8,
				next: "second-bite",
			},
			{
				id: "second-bite",
				kind: "run",
				windup: 0.42,
				rest: 1.1,
				cost: 24,
				range: { from: 0, to: 52 },
				time: 0.22,
				speed: 190,
				follow: true,
			},
		],
	},
	nature: { weak: "slash", resists: ["darkness", "earth"] },
	spoils: { part: "fang" },
	named: "beasts",
	missions: ["prey"],
});
