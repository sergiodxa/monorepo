/**
 * The wandering eye: it floats at a distance with its lid shut, which stops most of any blow. To shoot it has to
 * open wide, and then a thin line shows where the ray will go and the eye is as soft as it looks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wandering eye. */
export const WANDERING_EYE = defineMonster({
	species: {
		role: "shooter",
		stratum: "caves",
		manner: "distance",
		speed: 42,
		sight: 165,
		power: 1.7,
		protection: 0.5,
		life: 1,
		patience: { base: 0.4, each: 0.45 },
		keeps: { near: 80, far: 130 },
		moves: [
			{
				id: "gaze",
				kind: "shoot",
				shot: "ray",
				shows: true,
				windup: 0.9,
				rest: 1.3,
				cost: 36,
				range: { from: 0, to: 170 },
				speed: 330,
			},
		],
	},
	nature: { weak: "pierce", resists: ["light", "darkness"] },
	spoils: { part: "ear" },
	named: "spirits",
	roams: "anywhere",
	flies: true,
});

/** The share of a hit that goes through its lid while it is shut. */
export const LID = { lets: 0.35 } as const;
