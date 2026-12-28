/**
 * The Triton: a hunter of the deep who throws a trident that comes back to the hand. Until it does, there is
 * nothing left but the slap of a tail.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Triton. */
export const TRITON = defineMonster({
	species: {
		role: "shooter",
		stratum: "ruins",
		manner: "distance",
		speed: 50,
		sight: 152,
		power: 1.2,
		protection: 1,
		life: 1,
		patience: { base: 0.35, each: 0.4 },
		keeps: { near: 70, far: 118 },
		moves: [
			{
				id: "trident",
				kind: "throw",
				windup: 0.7,
				rest: 1.6,
				cost: 34,
				range: { from: 0, to: 140 },
				flies: 0.9,
				height: 9,
				radius: 11,
				comes: true,
				hands: "full",
			},
			{
				id: "tail-slap",
				kind: "sweep",
				windup: 0.5,
				rest: 1,
				cost: 22,
				range: { from: 0, to: 32 },
				reach: 28,
				arc: 1.2,
				time: 0.18,
				power: 0.45,
				hands: "empty",
				effects: { push: 0.6 },
			},
		],
	},
	nature: { weak: "lightning", resists: ["water", "pierce"] },
	spoils: { part: "fang", arms: [{ type: "weapon", weapon: "trident" }] },
	named: "folk",
	avoids: ["shadow"],
});
