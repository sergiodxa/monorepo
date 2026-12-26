/**
 * The being of thunder: it reaches a group before anybody and leaps from one foe to the next, each with a
 * blow of its own, but it falls to very little.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the being of thunder. */
export const THUNDER_ELEMENTAL: AllyData = {
	spell: "thunder-elemental",
	damage: "lightning",
	isElemental: true,
	speed: 118,
	life: { from: 6.5, to: 7.5 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1.1,
	reach: 26,
	arc: 0.9,
	presses: 90,
	windup: 0.35,
	strike: 0.14,
	rest: 0.65,
	ground: 28,
	leaps: { count: 2, more: 4, reach: 100, lands: 16 },
};
