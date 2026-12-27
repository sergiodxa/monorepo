/**
 * The Raven: a flock that circles the character and dives in turns. They are brave while they are many; once half of
 * the flock has fallen, the rest fly off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The raven, as every list of species reads it. */
export const RAVEN = defineMonster({
	species: {
		role: "swarm",
		stratum: "frozen",
		manner: "circle",
		speed: 80,
		sight: 140,
		power: 1.1,
		protection: 0,
		life: 1,
		patience: { base: 0.6, each: 0.6 },
		moves: [
			{
				id: "raven-dive",
				kind: "run",
				windup: 0.45,
				rest: 0.9,
				cost: 40,
				range: { from: 0, to: 96 },
				time: 0.5,
				speed: 235,
			},
		],
	},
	nature: { weak: "lightning", resists: ["earth", "darkness"] },
	spoils: { part: "wing" },
	named: "beasts",
	flies: true,
	missions: ["prey"],
});

/** How the last ones leave: their speed in pixels each second, and the seconds until they are gone. */
export const LEAVES = { speed: 130, after: 1.2 } as const;
