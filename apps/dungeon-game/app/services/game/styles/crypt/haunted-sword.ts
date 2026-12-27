/**
 * The Haunted Sword: a sword with nobody holding it. It points, waits, and flies in a straight line until it meets a
 * wall, where it stays stuck for a while.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The sword, as every list of species reads it. */
export const HAUNTED_SWORD = defineMonster({
	species: {
		role: "swarm",
		stratum: "frozen",
		manner: "circle",
		speed: 62,
		sight: 140,
		power: 1.3,
		protection: 0.4,
		life: 1,
		patience: { base: 0.5, each: 0.45 },
		moves: [
			{
				id: "sword-flight",
				kind: "run",
				windup: 0.75,
				rest: 0.9,
				cost: 40,
				range: { from: 0, to: 170 },
				time: 1.7,
				speed: 240,
				stun: 1.5,
			},
		],
	},
	nature: { weak: "lightning", resists: ["slash", "earth"] },
	spoils: {
		arms: [
			{ type: "weapon", weapon: "long-sword" },
			{ type: "weapon", weapon: "short-sword" },
		],
	},
	named: "stones",
	flies: true,
});
