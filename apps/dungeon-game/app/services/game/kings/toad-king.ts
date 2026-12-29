/**
 * The toad king: it leaps out of sight and comes down on whoever it looks at, and its tongue brings close whoever stays
 * away. Past half of its life it leaps again as soon as it lands, for as long as its breath lasts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Its leap: it is out of reach until it comes down on top of its mark. */
const LEAP = {
	id: "royal-leap",
	kind: "dive",
	mark: "slam",
	windup: 0.7,
	rest: 1.6,
	cost: 34,
	range: { from: 0, to: 260 },
	blind: true,
	time: 1.15,
	radius: 27,
	cooldown: 3.5,
	effects: { push: 1 },
} as const satisfies Move;

/** Its tongue, which brings whoever it reaches to its mouth. */
const TONGUE: Move = {
	id: "king-tongue",
	kind: "sweep",
	windup: 0.75,
	rest: 1.2,
	cost: 26,
	range: { from: 36, to: 122 },
	reach: 126,
	arc: 0.15,
	time: 0.32,
	power: 0.5,
	cooldown: 3,
	effects: { drag: 72 },
};

/** The toad king. */
export const TOAD_KING: King = {
	species: {
		...REIGN,
		stratum: "forest",
		power: 1.9,
		protection: 1.5,
		life: 11,
		manner: "court",
		speed: 34,
		moves: [{ ...HORN, id: "croak", brings: ["toad"], cooldown: 12 }, LEAP, TONGUE],
		phases: [
			{
				manner: "court",
				speed: 34,
				moves: [{ ...HORN, id: "croak", brings: ["toad", "toad"], cooldown: 12 }, LEAP, TONGUE],
			},
			{
				manner: "court",
				speed: 40,
				opens: "croak",
				moves: [
					{ ...HORN, id: "croak", brings: ["toad", "toad", "toad"], cooldown: 12 },
					{ ...LEAP, windup: 0.5, next: LEAP.id },
					TONGUE,
				],
			},
		],
	},
	nature: { weak: "lightning", resists: ["water", "earth"] },
	court: ["toad"],
	realm: { strata: ["forest"] },
	waits: 2,
};
