/**
 * The headless rider: it rides across the room, and throws the lantern it has for a head, which comes back to its hand.
 * Until it does, the rider sees nothing and rides wherever its horse goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The headless rider. */
export const HEADLESS_RIDER = defineMonster({
	species: {
		role: "rusher",
		stratum: "frozen",
		manner: "approach",
		speed: 52,
		sight: 160,
		power: 1.8,
		protection: 1.1,
		life: 2,
		patience: { base: 0.5, each: 0.3 },
		moves: [
			{
				id: "rider-charge",
				kind: "run",
				windup: 0.6,
				rest: 1.05,
				cost: 34,
				range: { from: 0, to: 190 },
				time: 1.15,
				speed: 225,
				touch: 15,
				stun: 1.1,
				hands: "full",
			},
			{
				id: "lantern-head",
				kind: "throw",
				windup: 0.7,
				rest: 0.35,
				cost: 26,
				range: { from: 36, to: 150 },
				flies: 0.9,
				height: 12,
				radius: 9,
				power: 0.8,
				comes: true,
				hands: "full",
				cooldown: 4.5,
				effects: { burn: 1 },
			},
			{
				id: "blind-ride",
				kind: "run",
				windup: 0.5,
				rest: 1.2,
				cost: 26,
				range: { from: 0, to: 220 },
				time: 0.9,
				speed: 215,
				touch: 15,
				stun: 1.6,
				hands: "empty",
			},
		],
	},
	nature: { weak: "lightning", resists: ["pierce", "wind"] },
	spoils: { part: "bone", arms: [{ type: "weapon", weapon: "long-sword" }] },
	named: "folk",
	isUndead: true,
	missions: ["champion", "omen"],
});

/** How far off its aim the horse of a rider that sees nothing goes, in radians to one side or the other. */
export const BLIND = { astray: 0.75 } as const;
