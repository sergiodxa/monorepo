/**
 * The Spiderling: one of many. It waits in the dark of the ceiling, drops where a shadow grows, nips at a heel and
 * climbs back up its thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Spiderling. */
export const SPIDERLING = defineMonster({
	species: {
		role: "swarm",
		grace: 6,
		stratum: "forest",
		manner: "approach",
		speed: 66,
		sight: 116,
		power: 0.9,
		protection: 0,
		life: 1,
		hides: true,
		patience: { base: 0.45, each: 0.4 },
		moves: [
			{
				id: "brood-drop",
				kind: "dive",
				mark: "slam",
				windup: 0.45,
				rest: 1.1,
				cost: 34,
				range: { from: 0, to: 220 },
				blind: true,
				time: 1.05,
				radius: 12,
				power: 0.9,
				cooldown: 5.5,
			},
			{
				id: "brood-nip",
				kind: "run",
				windup: 0.42,
				rest: 1,
				cost: 26,
				range: { from: 0, to: 44 },
				time: 0.22,
				speed: 180,
				touch: 10,
				effects: { poison: 1 },
			},
		],
	},
	nature: { weak: "water", resists: ["darkness", "earth"] },
	spoils: { part: "fang" },
	named: "crawlers",
	avoids: ["call", "shadow"],
});
