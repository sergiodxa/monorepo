/**
 * The Burstcap: a mushroom on two short legs that runs up to the character, swells and bursts. It leaves the same
 * spores where it falls, and they spare nobody, so it is best beaten among the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/**
 * Its spores: how far they reach, the share of their power the other foes take, the seconds they poison for, and the
 * warning they give when it bursts by itself, whose signal came before, and when somebody beats it.
 */
export const SPORES = { radius: 27, foes: 0.6, poison: 3.5, bursts: 0.1, falls: 0.75 } as const;

/** The Burstcap. */
export const BURST_CAP = defineMonster({
	species: {
		role: "swarm",
		stratum: "forest",
		manner: "approach",
		speed: 74,
		sight: 124,
		power: 1.3,
		protection: 0,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		moves: [
			{
				id: "cap-burst",
				kind: "slam",
				mark: "venom",
				at: "self",
				windup: 0.8,
				rest: 1.6,
				cost: 40,
				range: { from: 0, to: 30 },
				radius: SPORES.radius,
				effects: { poison: SPORES.poison },
			},
		],
	},
	nature: { weak: "fire", resists: ["earth", "blunt"] },
	spoils: { part: "hide" },
	named: "crawlers",
	avoids: ["burst", "thirst"],
});
