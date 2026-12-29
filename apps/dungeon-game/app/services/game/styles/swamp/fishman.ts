/**
 * The Fishman: it crouches and leaps behind its harpoon. In the water nobody catches it, and out of it its feet are in
 * its way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** What multiplies its walk in the water and on dry floor. */
export const SWIM = { wet: 1.9, dry: 0.8 } as const;

/** The Fishman. */
export const FISHMAN = defineMonster({
	species: {
		role: "rusher",
		stratum: "ruins",
		manner: "circle",
		speed: 56,
		sight: 136,
		power: 1.4,
		protection: 0.8,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		moves: [
			{
				id: "fishman-leap",
				kind: "run",
				windup: 0.45,
				rest: 1.05,
				cost: 34,
				range: { from: 0, to: 92 },
				time: 0.42,
				speed: 215,
			},
		],
	},
	nature: { weak: "lightning", resists: ["water", "ice"] },
	spoils: { arms: [{ type: "weapon", weapon: "trident" }] },
	named: "folk",
	habitat: "~",
	missions: ["prey"],
	avoids: ["embers"],
});
