/**
 * The skeleton with a sword and a shield, which foes look at first and which stands in front of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the warrior. */
export const WARRIOR: AllyData = {
	spell: "skeleton-warrior",
	damage: "slash",
	isElemental: false,
	speed: 62,
	life: { from: 2.4, to: 2.4 },
	guards: { front: 0.7, rest: 1 },
	isFirm: false,
	draws: 0.9,
	reach: 24,
	arc: 1,
	presses: 45,
	windup: 0.45,
	strike: 0.2,
	rest: 1.05,
};
