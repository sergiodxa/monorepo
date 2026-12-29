/**
 * The Lizardman: a hunter of the reeds that lunges behind its spear, and whose tail answers whoever goes around it while
 * it gets its breath back. At the order of its king it advances with all the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The tail that answers whoever is behind it: its move, and how near they have to be, in pixels. */
export const TAIL = { move: "lizardman-tail", near: 38, again: 2.6 } as const;

/** The Lizardman. */
export const LIZARDMAN = defineMonster({
	species: {
		role: "rusher",
		stratum: "ruins",
		manner: "approach",
		speed: 56,
		sight: 132,
		power: 1.5,
		protection: 1.1,
		life: 1,
		patience: { base: 0.35, each: 0.35 },
		moves: [
			{
				id: "lizardman-lunge",
				kind: "run",
				windup: 0.5,
				rest: 1.25,
				cost: 32,
				range: { from: 0, to: 84 },
				time: 0.34,
				speed: 235,
			},
			{
				id: TAIL.move,
				kind: "sweep",
				windup: 0.5,
				rest: 1.1,
				cost: 24,
				range: { from: 0, to: 44 },
				reach: 40,
				arc: 1.3,
				time: 0.24,
				power: 0.8,
				cooldown: TAIL.again,
				follow: true,
				effects: { push: 0.7 },
			},
			{
				id: "lizardman-advance",
				kind: "run",
				windup: 0.7,
				rest: 1.3,
				cost: 20,
				range: { from: 0, to: 400 },
				time: 0.9,
				speed: 130,
				follow: true,
			},
		],
	},
	nature: { weak: "ice", resists: ["water", "slash"] },
	spoils: { part: "hide", arms: [{ type: "weapon", weapon: "spear" }] },
	named: "folk",
	missions: ["upright"],
});
