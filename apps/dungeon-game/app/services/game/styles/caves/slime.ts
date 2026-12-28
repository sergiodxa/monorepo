/**
 * The slime: it squashes flat and hops onto whoever is in front. Any blow but one of ice splits it in two, and
 * each half grows back to a whole one when nobody touches it for a while, so one left alone becomes many.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The slime. */
export const SLIME = defineMonster({
	species: {
		role: "swarm",
		grace: 4,
		stratum: "caves",
		manner: "approach",
		speed: 40,
		sight: 108,
		power: 1.1,
		protection: 0,
		life: 0.5,
		patience: { base: 0.5, each: 0.4 },
		falls: { kind: "split", into: 2, unless: "ice", crowd: 8 },
		moves: [
			{
				id: "hop",
				kind: "run",
				windup: 0.5,
				rest: 0.95,
				cost: 34,
				range: { from: 0, to: 60 },
				time: 0.36,
				speed: 180,
			},
		],
	},
	nature: { weak: "ice", resists: ["slash", "water"] },
	spoils: { part: "ear" },
	named: "beasts",
	avoids: ["shadow", "embers", "burst"],
});

/** How a half of a slime grows back: the seconds nobody has to touch it for. */
export const REGROWTH = { after: 10 } as const;
