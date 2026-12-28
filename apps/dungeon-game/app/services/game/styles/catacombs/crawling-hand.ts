/**
 * The crawling hand: it waits with only its fingers out of the floor, and leaps to grab an ankle. It holds on for a while,
 * and a roll or a blow shakes it off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** How long it holds on, and how long it lies there once it lets go or is shaken off, in seconds. */
export const GRASP = { holds: 2.2, rests: 1.1 } as const;

/** The crawling hand. */
export const CRAWLING_HAND = defineMonster({
	species: {
		role: "ambusher",
		grace: 5,
		stratum: "caves",
		manner: "approach",
		speed: 44,
		sight: 84,
		power: 0.8,
		protection: 0.4,
		life: 0.5,
		patience: { base: 0.3, each: 0.5 },
		hides: true,
		moves: [
			{
				id: "hand-grab",
				kind: "run",
				windup: 0.45,
				rest: 0.9,
				cost: 34,
				range: { from: 0, to: 56 },
				time: 0.3,
				speed: 205,
				effects: { slow: 0.4 },
			},
		],
	},
	nature: { weak: "slash", resists: ["ice", "earth"] },
	spoils: { part: "bone" },
	named: "crawlers",
	isUndead: true,
	avoids: ["shadow", "embers", "burst"],
});
