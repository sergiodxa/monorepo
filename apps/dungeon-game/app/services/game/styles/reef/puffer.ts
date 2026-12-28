/**
 * The Pufferfish: it floats over the floor at its own pace, fills itself with air, and lets go of all of its spines
 * at once, in every direction and with gaps between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The spines of a volley, which leave all around it. */
const SPINES = 9;

/** The Pufferfish. */
export const PUFFER = defineMonster({
	species: {
		role: "swarm",
		stratum: "ruins",
		manner: "flutter",
		speed: 42,
		sight: 124,
		power: 1.1,
		protection: 0,
		life: 1,
		patience: { base: 0.7, each: 0.8 },
		moves: [
			{
				id: "spines",
				kind: "shoot",
				shot: "spine",
				windup: 0.85,
				rest: 1.5,
				cost: 40,
				range: { from: 0, to: 62 },
				speed: 118,
				count: SPINES,
				spread: (Math.PI * 2) / SPINES,
				power: 0.7,
			},
		],
	},
	nature: { weak: "pierce", resists: ["water", "wind"] },
	spoils: { part: "hide" },
	named: "beasts",
	flies: true,
});
