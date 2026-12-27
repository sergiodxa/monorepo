/**
 * The Hydra Spawn: three heads on a body too small for them, that lunges with all of them at once. Beaten, it
 * comes apart into two smaller ones, unless fire closed the wound, as with its mother.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Hydra Spawn. */
export const HYDRA_SPAWN = defineMonster({
	species: {
		role: "rusher",
		stratum: "ruins",
		manner: "approach",
		speed: 58,
		sight: 136,
		power: 1.4,
		protection: 1.2,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		falls: { kind: "split", into: 2, unless: "fire" },
		moves: [
			{
				id: "three-bites",
				kind: "run",
				windup: 0.48,
				rest: 1,
				cost: 34,
				range: { from: 0, to: 96 },
				time: 0.42,
				speed: 205,
			},
		],
	},
	nature: { weak: "fire", resists: ["darkness", "blunt"] },
	spoils: { part: "fang" },
	named: "beasts",
	missions: ["prey"],
	avoids: ["call"],
});
