/**
 * The boar: it lowers its tusks, paws the ground and runs in one straight line until something stops it. It cannot
 * turn, so whatever stands behind whoever it wants is what it hits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The boar. */
export const BOAR = defineMonster({
	species: {
		role: "rusher",
		stratum: "forest",
		manner: "circle",
		speed: 54,
		sight: 150,
		power: 1.6,
		protection: 0.9,
		life: 1,
		patience: { base: 0.4, each: 0.45 },
		commits: true,
		moves: [
			{
				id: "boar-charge",
				kind: "run",
				windup: 0.5,
				rest: 0.9,
				cost: 40,
				range: { from: 0, to: 180 },
				time: 1.7,
				speed: 205,
				touch: 13,
				stun: 0.8,
				effects: { push: 0.6 },
			},
		],
	},
	nature: { weak: "ice", resists: ["earth", "blunt"] },
	spoils: { part: "hide" },
	named: "beasts",
	missions: ["prey"],
	avoids: ["shadow"],
});
