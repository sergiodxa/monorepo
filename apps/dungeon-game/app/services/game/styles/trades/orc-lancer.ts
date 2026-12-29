/**
 * The orc with a spear: it holds its ground at the length of its shaft, and whoever its thrust reaches is pushed back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The orc with a spear. */
export const ORC_LANCER = defineMonster({
	species: {
		role: "rusher",
		stratum: "forge",
		manner: "distance",
		speed: 40,
		sight: 132,
		power: 1.9,
		protection: 1.4,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		keeps: { near: 40, far: 60 },
		moves: [
			{
				id: "orc-thrust",
				kind: "sweep",
				windup: 0.65,
				rest: 1.15,
				cost: 32,
				range: { from: 0, to: 74 },
				reach: 62,
				arc: 0.24,
				time: 0.22,
				step: 90,
				effects: { push: 1.6 },
			},
		],
	},
	nature: { weak: "lightning", resists: ["blunt", "fire"] },
	spoils: { part: "fang", arms: [{ type: "weapon", weapon: "spear" }] },
	named: "folk",
	missions: ["champion"],
	roams: "anywhere",
});
