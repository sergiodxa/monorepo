/**
 * The Greater Demon: it opens a ring of fire around its hooves for imps to come out of, and any blow while it does closes the
 * ring before anybody comes. Up close it claws with both hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The ring imps come from: how many come, how many times in a fight, and how wide it burns, in pixels. */
export const IMP_RING = { imps: 2, most: 2, radius: 25 } as const;

/** The greater demon. */
export const GREATER_DEMON = defineMonster({
	species: {
		role: "caller",
		stratum: "forge",
		manner: "approach",
		speed: 38,
		sight: 144,
		power: 2.1,
		protection: 1.8,
		life: 1,
		patience: { base: 0.35, each: 0.35 },
		moves: [
			{
				id: "imp-ring",
				kind: "call",
				windup: 0.8,
				rest: 1,
				cost: 30,
				range: { from: 0, to: 180 },
				cooldown: 9,
				blind: true,
				time: 0.5,
				brings: ["imp", "imp"],
				most: IMP_RING.most,
				crowd: 5,
			},
			{
				id: "demon-claws",
				kind: "sweep",
				windup: 0.55,
				rest: 1.1,
				cost: 30,
				range: { from: 0, to: 56 },
				reach: 38,
				arc: 1.1,
				time: 0.24,
				step: 130,
			},
		],
	},
	nature: { weak: "light", resists: ["fire", "darkness"] },
	spoils: { part: "wing" },
	named: "folk",
	missions: ["giant", "omen", "champion", "upright"],
	avoids: ["call", "shadow", "embers"],
});
