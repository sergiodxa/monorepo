/**
 * The slime king: it calls nobody, since each blow takes slimes off it. It begins huge, slow and heavy, and
 * ends as small as any other slime, much faster and lighter of hand. Its color is that of its floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { REIGN } from "./king";

/** Its leap: up out of sight, and down where the ring on the floor says. */
const LEAP: Move = {
	id: "leap",
	kind: "dive",
	mark: "slam",
	windup: 0.75,
	rest: 1.7,
	cost: 34,
	range: { from: 0, to: 420 },
	blind: true,
	time: 1.35,
	radius: 40,
	cooldown: 3.4,
};

/** Its hop, straight at whoever is close. */
const LUNGE: Move = {
	id: "lunge",
	kind: "run",
	windup: 0.65,
	rest: 1.2,
	cost: 30,
	range: { from: 0, to: 96 },
	time: 0.42,
	speed: 170,
	power: 0.8,
};

/** The slime king. */
export const SLIME_KING: King = {
	species: {
		...REIGN,
		stratum: "caves",
		power: 1.9,
		protection: 0.2,
		life: 13,
		manner: "approach",
		speed: 30,
		moves: [LEAP, LUNGE],
		phases: [
			{ manner: "approach", speed: 30, moves: [LEAP, LUNGE] },
			{
				manner: "approach",
				speed: 34,
				opens: "leap",
				moves: [
					{ ...LEAP, windup: 0.5, rest: 1.3, time: 1.1, cooldown: 2.4 },
					{ ...LUNGE, windup: 0.5, rest: 0.95, range: { from: 0, to: 110 } },
				],
			},
		],
	},
	nature: { weak: "ice", resists: ["water", "earth"] },
	court: [],
	waits: 0,
	realm: {},
};
