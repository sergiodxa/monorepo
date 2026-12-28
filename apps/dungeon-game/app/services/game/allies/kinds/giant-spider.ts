/**
 * The giant spider of the threads: it wraps one foe in silk, leaps to the next and leaves them all still, so
 * whoever fights beside it has time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

import { WRAPS } from "../balance";

/** The numbers of the giant spider. */
export const GIANT_SPIDER: AllyData = {
	spell: "giant-spider",
	damage: "slash",
	isElemental: false,
	speed: 84,
	life: { from: 5.5, to: 6.5 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1,
	reach: 28,
	arc: 0.8,
	presses: 74,
	windup: 0.5,
	strike: 0.2,
	rest: 1.1,
	leaps: { count: 1, more: 3, reach: 96, lands: 18 },
	wraps: WRAPS,
};
