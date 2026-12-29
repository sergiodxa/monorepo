/**
 * The Hydra that lives in the nest once Lerna has fallen: three heads that bite one after another. Fire closes one of
 * its necks for good, until a single head is left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SweepMove } from "../../foes/moves";

import { defineMonster } from "../monster";

/** The bite each volley begins with, by the heads it has lost: three bites, two, and one. */
export const FIRST_BITES = ["hydra-left", "hydra-right", "hydra-middle"] as const;

/** Seconds before fire can close another of its necks. */
export const SEARED = 1;

/** What the bite of any head is. */
const BITE = {
	kind: "sweep",
	windup: 0.34,
	rest: 1.6,
	cost: 14,
	range: { from: 0, to: 72 },
	reach: 38,
	arc: 0.7,
	time: 0.2,
	step: 150,
	power: 0.75,
} as const satisfies Omit<SweepMove, "id">;

/** The Hydra of the nest. */
export const COMMON_HYDRA = defineMonster({
	species: {
		role: "rusher",
		stratum: "ruins",
		manner: "approach",
		speed: 36,
		sight: 150,
		power: 1.8,
		protection: 1.4,
		life: 2.4,
		grace: 7,
		commits: true,
		patience: { base: 0.4, each: 0.4 },
		moves: [
			{ ...BITE, id: FIRST_BITES[0], windup: 0.7, next: FIRST_BITES[1] },
			{ ...BITE, id: FIRST_BITES[1], windup: 0.5, next: FIRST_BITES[2] },
			{ ...BITE, id: FIRST_BITES[2], windup: 0.5 },
			{
				id: "hydra-spit",
				kind: "shoot",
				shot: "venom",
				windup: 0.8,
				rest: 1.2,
				cost: 26,
				range: { from: 72, to: 170 },
				speed: 130,
				power: 0.6,
				effects: { poison: 2 },
				cooldown: 3,
			},
		],
	},
	nature: { weak: "fire", resists: ["water", "darkness"] },
	spoils: { part: "fang" },
	named: "beasts",
	missions: ["prey", "champion"],
	avoids: ["call"],
});
