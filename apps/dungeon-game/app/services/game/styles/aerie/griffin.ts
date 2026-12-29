/**
 * The griffin: one beat of its wings pushes away whoever is in front, and then it goes up and comes down where
 * they ended.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The griffin. */
export const GRIFFIN = defineMonster({
	species: {
		role: "rusher",
		stratum: "forest",
		manner: "approach",
		speed: 52,
		sight: 140,
		power: 1.8,
		protection: 1.1,
		life: 1,
		patience: { base: 0.35, each: 0.45 },
		moves: [
			{
				id: "griffin-gust",
				kind: "sweep",
				windup: 0.6,
				rest: 0.9,
				cost: 26,
				range: { from: 0, to: 66 },
				reach: 78,
				arc: 0.6,
				time: 0.34,
				power: 0.4,
				effects: { drag: -58 },
				next: "griffin-dive",
			},
			{
				id: "griffin-dive",
				kind: "dive",
				mark: "slam",
				windup: 0.35,
				rest: 1.5,
				cost: 34,
				range: { from: 0, to: 400 },
				time: 0.9,
				radius: 22,
				blind: true,
				follow: true,
			},
		],
	},
	nature: { weak: "pierce", resists: ["wind", "light"] },
	spoils: { part: "wing" },
	named: "beasts",
	missions: ["prey", "champion"],
	avoids: ["shadow"],
});
