/**
 * The Young Bull: it paws the floor, lowers its horns and runs in a straight line over whoever is in the way,
 * its own side included. A wall or a pillar at the end of the run stuns it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** What it does to another foe it runs over: the power it has on the first floor, and how close it has to pass. */
export const TRAMPLE = { power: 1.2, reach: 14, stun: 0.7 } as const;

/** The Young Bull. */
export const YOUNG_BULL = defineMonster({
	species: {
		role: "rusher",
		stratum: "caves",
		manner: "approach",
		speed: 50,
		sight: 150,
		power: 1.7,
		protection: 1,
		life: 1,
		patience: { base: 0.4, each: 0.4 },
		moves: [
			{
				id: "bull-rush",
				kind: "run",
				windup: 0.8,
				rest: 0.9,
				cost: 40,
				range: { from: 30, to: 230 },
				time: 1.3,
				speed: 232,
				touch: 14,
				stun: 1.9,
				effects: { push: 0.8 },
			},
			{
				id: "bull-toss",
				kind: "sweep",
				windup: 0.48,
				rest: 0.9,
				cost: 28,
				range: { from: 0, to: 32 },
				reach: 28,
				arc: 0.9,
				time: 0.2,
				power: 0.7,
			},
		],
	},
	nature: { weak: "pierce", resists: ["blunt", "wind"] },
	spoils: { part: "hide" },
	named: "beasts",
	missions: ["upright"],
	avoids: ["shadow"],
});
