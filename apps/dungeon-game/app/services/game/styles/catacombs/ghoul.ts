/**
 * The ghoul: it runs on all fours after whoever bleeds. The more wounds the character has, the faster it is, so one met
 * unhurt is slow and one met at the end of a trip is the first to deal with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** What each wound of the character adds to its speed, as a share, and the most they add together. */
export const SCENT = { each: 0.18, most: 0.9 } as const;

/** The ghoul. */
export const GHOUL = defineMonster({
	species: {
		role: "rusher",
		stratum: "caves",
		manner: "circle",
		speed: 46,
		sight: 132,
		power: 1.5,
		protection: 0.7,
		life: 1,
		patience: { base: 0.35, each: 0.4 },
		moves: [
			{
				id: "ghoul-leap",
				kind: "run",
				windup: 0.45,
				rest: 1,
				cost: 34,
				range: { from: 0, to: 80 },
				time: 0.36,
				speed: 235,
				touch: 12,
			},
		],
	},
	nature: { weak: "fire", resists: ["darkness", "ice"] },
	spoils: { part: "fang" },
	named: "bones",
	isUndead: true,
	missions: ["prey"],
	avoids: ["shadow"],
});
