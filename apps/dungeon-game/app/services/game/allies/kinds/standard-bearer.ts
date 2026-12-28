/**
 * Somebody who carries a standard into the fight: they hardly strike, and whoever stands near them hits harder and
 * recovers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the standard-bearer. */
export const STANDARD_BEARER: AllyData = {
	spell: "standard-bearer",
	damage: "slash",
	isElemental: false,
	speed: 64,
	life: { from: 7, to: 8 },
	guards: { front: 0.9, rest: 1 },
	isFirm: false,
	draws: 1.3,
	reach: 32,
	arc: 0.8,
	presses: 40,
	windup: 0.7,
	strike: 0.2,
	rest: 2,
	roams: 46,
	rallies: {
		radius: 84,
		wider: 112,
		gains: 0.2,
		mends: 0.035,
		treats: 8,
		stamina: 10,
		stays: 8,
	},
};
