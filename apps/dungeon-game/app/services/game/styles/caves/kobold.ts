/**
 * The kobold: only its eyes show behind a stone until somebody passes. It jabs and then keeps away, throwing snares
 * that stay on the floor and slow whoever steps on them, foes included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The kobold. */
export const KOBOLD = defineMonster({
	species: {
		role: "ambusher",
		stratum: "caves",
		manner: "timid",
		speed: 58,
		sight: 124,
		power: 1.2,
		protection: 0.5,
		life: 1,
		patience: { base: 0.35, each: 0.35 },
		hides: true,
		moves: [
			{
				id: "jab",
				kind: "run",
				windup: 0.45,
				rest: 0.9,
				cost: 32,
				range: { from: 0, to: 62 },
				time: 0.26,
				speed: 215,
			},
			{
				id: "rope-snare",
				kind: "slam",
				mark: "snare",
				at: "hero",
				windup: 0.65,
				rest: 0.8,
				cost: 26,
				range: { from: 62, to: 150 },
				radius: 14,
				lasts: 6,
				power: 0.35,
				cooldown: 5,
				effects: { slow: 1.4 },
			},
		],
	},
	nature: { weak: "water", resists: ["earth", "fire"] },
	spoils: { part: "ear", arms: [{ type: "weapon", weapon: "spear" }] },
	named: "folk",
	avoids: ["shadow"],
});

/** The seconds a snare slows another foe for, renewed while it stands on it. */
export const SNARE = { slows: 0.4 } as const;
