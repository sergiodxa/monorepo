/**
 * The harpy: it throws feathers from the air, keeping its distance, and swoops on whoever stays close. After a
 * swoop it comes down to get its breath back, and that is the time to hit it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** What a swoop leaves a harpy with, so it comes down to rest after it. */
export const LANDED = { stamina: 24 } as const;

/** The harpy. */
export const HARPY = defineMonster({
	species: {
		role: "shooter",
		stratum: "forest",
		manner: "distance",
		speed: 62,
		sight: 170,
		power: 1.4,
		protection: 0.3,
		life: 1,
		keeps: { near: 78, far: 130 },
		patience: { base: 0.4, each: 0.5 },
		moves: [
			{
				id: "harpy-feathers",
				kind: "shoot",
				shot: "feather",
				windup: 0.65,
				rest: 0.9,
				cost: 30,
				range: { from: 56, to: 165 },
				speed: 165,
				count: 3,
				spread: 0.3,
				power: 0.8,
			},
			{
				id: "harpy-swoop",
				kind: "run",
				windup: 0.55,
				rest: 1.4,
				cost: 44,
				range: { from: 0, to: 92 },
				time: 0.52,
				speed: 235,
				cooldown: 2.4,
			},
		],
	},
	nature: { weak: "lightning", resists: ["wind", "light"] },
	spoils: { part: "wing" },
	named: "folk",
	flies: true,
	avoids: ["shadow", "embers"],
});
