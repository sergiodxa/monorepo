/**
 * The jelly cube: a block so clear that it is hardly seen until somebody is about to walk into it. It falls whole on
 * whoever is in front, sticks to them for a moment, and leaves what it swallowed long ago when it breaks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The jelly cube. */
export const GEL_CUBE = defineMonster({
	species: {
		role: "ambusher",
		stratum: "caves",
		manner: "approach",
		speed: 26,
		sight: 96,
		power: 1.35,
		protection: 0.6,
		life: 2.5,
		patience: { base: 0.4, each: 0.3 },
		hides: true,
		moves: [
			{
				id: "cube-fall",
				kind: "run",
				windup: 0.7,
				rest: 1.3,
				cost: 34,
				range: { from: 0, to: 62 },
				time: 0.4,
				speed: 150,
				touch: 17,
				effects: { slow: 1.4 },
			},
		],
	},
	nature: { weak: "lightning", resists: ["pierce", "slash"] },
	spoils: {},
	named: "beasts",
	roams: "anywhere",
	avoids: ["shadow", "embers"],
});

/** The luck of the piece a cube had inside, that of any other of its floor. */
export const SWALLOWED = { luck: 1 } as const;
