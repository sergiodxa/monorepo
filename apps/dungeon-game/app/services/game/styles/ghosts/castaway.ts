/**
 * The Castaway: it comes out of the wall nearest to the character with its lantern ahead, and sweeps a broken oar that leaves
 * them heavy with water. A puddle stays where it came out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Castaway. */
export const CASTAWAY = defineMonster({
	species: {
		role: "ambusher",
		stratum: "ruins",
		manner: "approach",
		speed: 38,
		sight: 124,
		power: 1.4,
		protection: 0.8,
		life: 1,
		patience: { base: 0.3, each: 0.3 },
		hides: true,
		moves: [
			{
				id: "tide-in",
				kind: "dive",
				at: "wall",
				mark: "slam",
				windup: 0.5,
				rest: 0.35,
				cost: 22,
				range: { from: 0, to: 400 },
				blind: true,
				time: 1.3,
				radius: 0,
				cooldown: 3.6,
				next: "oar",
			},
			{
				id: "oar",
				kind: "sweep",
				windup: 0.6,
				rest: 1.25,
				cost: 32,
				range: { from: 0, to: 60 },
				reach: 40,
				arc: 1.5,
				time: 0.28,
				step: 80,
				effects: { slow: 1.4, push: 1 },
			},
		],
	},
	nature: { weak: "lightning", resists: ["water", "pierce"] },
	spoils: { part: "bone" },
	named: "spirits",
	isUndead: true,
	roams: "anywhere",
	avoids: ["shadow", "embers"],
});

/** The puddle it leaves where it comes out: how wide, in pixels, and the seconds it lasts. */
export const DRIPS = { radius: 20, lasts: 9 } as const;
