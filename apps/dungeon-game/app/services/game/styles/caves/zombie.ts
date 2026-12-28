/**
 * The zombie: slow, tough and in no hurry. It raises both arms and lets itself fall forward, and nothing short of a
 * stun stops it halfway, so the answer is to step aside and hit it while it lies on its face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The zombie. */
export const ZOMBIE = defineMonster({
	species: {
		role: "rusher",
		stratum: "caves",
		manner: "approach",
		speed: 24,
		sight: 116,
		power: 2,
		protection: 1.8,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		commits: true,
		moves: [
			{
				id: "topple",
				kind: "run",
				windup: 0.8,
				rest: 1.5,
				cost: 36,
				range: { from: 0, to: 48 },
				time: 0.3,
				speed: 175,
				touch: 15,
			},
		],
	},
	nature: { weak: "light", resists: ["darkness", "ice"] },
	spoils: { part: "bone" },
	named: "bones",
	isUndead: true,
	missions: ["upright"],
});
