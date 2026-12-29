/**
 * The Ghost Knight: it comes out of the wall, salutes and cuts. On foot it raises its sword and waits: a blow to its front
 * then is stopped and answered.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Ghost Knight. */
export const GHOST_KNIGHT = defineMonster({
	species: {
		role: "ambusher",
		stratum: "frozen",
		manner: "approach",
		speed: 42,
		sight: 130,
		power: 1.7,
		protection: 1.1,
		life: 1,
		patience: { base: 0.3, each: 0.3 },
		hides: true,
		moves: [
			{
				id: "post-in",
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
				cooldown: 4.4,
				next: "salute-cut",
			},
			{
				id: "old-watch",
				kind: "poise",
				windup: 0.4,
				rest: 0.7,
				cost: 14,
				range: { from: 0, to: 70 },
				time: 1.2,
				cooldown: 5,
				answer: "watch-answer",
			},
			{
				id: "salute-cut",
				kind: "sweep",
				windup: 0.65,
				rest: 1.2,
				cost: 30,
				range: { from: 0, to: 62 },
				reach: 38,
				arc: 1.1,
				time: 0.22,
				step: 110,
			},
			{
				id: "watch-answer",
				kind: "sweep",
				windup: 0.34,
				rest: 1.3,
				cost: 20,
				range: { from: 0, to: 60 },
				reach: 38,
				arc: 1,
				time: 0.2,
				step: 90,
				follow: true,
			},
		],
	},
	nature: { weak: "light", resists: ["darkness", "slash"] },
	spoils: { part: "bone", arms: [{ type: "weapon", weapon: "short-sword" }] },
	named: "spirits",
	isUndead: true,
	roams: "anywhere",
	avoids: ["shadow", "embers"],
});
