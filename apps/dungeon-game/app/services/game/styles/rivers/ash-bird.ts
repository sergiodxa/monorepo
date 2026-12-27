/**
 * The Ash Bird: it keeps its distance and shakes burning feathers off in a fan. Beaten, it falls into ashes
 * and comes out of them whole, once, unless somebody strikes the ashes first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Ash Bird. */
export const ASH_BIRD = defineMonster({
	species: {
		role: "shooter",
		stratum: "forge",
		manner: "distance",
		speed: 58,
		sight: 160,
		power: 1.1,
		protection: 0.7,
		life: 1,
		patience: { base: 0.35, each: 0.4 },
		keeps: { near: 80, far: 126 },
		falls: { kind: "rise", after: 3.4 },
		moves: [
			{
				id: "ash-feathers",
				kind: "shoot",
				shot: "fire",
				windup: 0.75,
				rest: 1.25,
				cost: 34,
				range: { from: 0, to: 160 },
				speed: 125,
				count: 3,
				spread: 0.36,
				effects: { burn: 1.5 },
			},
		],
	},
	nature: { weak: "wind", resists: ["earth", "darkness"] },
	spoils: { part: "wing" },
	named: "beasts",
	flies: true,
	avoids: ["embers", "burst"],
});
