/**
 * The Gorgon: a reptile with a nest of snakes for hair. Her gaze fills a wide cone in front of her and turns to stone only
 * whoever is looking at her.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Gorgon. */
export const GORGON = defineMonster({
	species: {
		role: "shooter",
		stratum: "ruins",
		manner: "distance",
		speed: 44,
		sight: 150,
		power: 1.7,
		protection: 1,
		life: 1,
		patience: { base: 0.4, each: 0.35 },
		keeps: { near: 58, far: 92 },
		moves: [
			{
				id: "gorgon-gaze",
				kind: "sweep",
				windup: 1,
				rest: 1.35,
				cost: 34,
				range: { from: 0, to: 108 },
				reach: 118,
				arc: 0.52,
				time: 0.3,
			},
		],
	},
	nature: { weak: "slash", resists: ["earth", "darkness"] },
	spoils: { part: "fang" },
	named: "beasts",
	avoids: ["shadow", "embers"],
});
