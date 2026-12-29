/**
 * The goblin with a spear: it keeps the length of its shaft away, thrusts in a narrow line and hops back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The goblin with a spear. */
export const GOBLIN_LANCER = defineMonster({
	species: {
		role: "rusher",
		stratum: "caves",
		manner: "distance",
		speed: 60,
		sight: 132,
		power: 1.1,
		protection: 0.6,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		keeps: { near: 42, far: 62 },
		moves: [
			{
				id: "goblin-thrust",
				kind: "sweep",
				windup: 0.55,
				rest: 1.15,
				cost: 32,
				range: { from: 0, to: 74 },
				reach: 62,
				arc: 0.24,
				time: 0.22,
				step: 90,
			},
		],
	},
	nature: { weak: "slash", resists: ["earth", "blunt"] },
	spoils: { part: "ear", arms: [{ type: "weapon", weapon: "spear" }] },
	named: "folk",
	missions: ["prey"],
	roams: "anywhere",
});
