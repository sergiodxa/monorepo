/**
 * The Octopus: it fills its head and spits a ball of ink that bursts where the character was, and stays there as a pool
 * that slows whoever steps in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The pools of ink: the move that spits them, their radius and the seconds they stay. */
export const INK = { move: "octopus-ink", radius: 21, lasts: 8 } as const;

/** The Octopus. */
export const OCTOPUS = defineMonster({
	species: {
		role: "shooter",
		stratum: "ruins",
		manner: "distance",
		speed: 38,
		sight: 150,
		power: 1.3,
		protection: 0.6,
		life: 1,
		patience: { base: 0.4, each: 0.4 },
		keeps: { near: 66, far: 112 },
		moves: [
			{
				id: INK.move,
				kind: "throw",
				windup: 0.7,
				rest: 1.3,
				cost: 32,
				range: { from: 0, to: 150 },
				flies: 0.6,
				height: 26,
				radius: 17,
			},
		],
	},
	nature: { weak: "slash", resists: ["water", "darkness"] },
	spoils: { part: "hide" },
	named: "beasts",
	avoids: ["shadow", "embers"],
});
