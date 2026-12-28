/**
 * The warrior of marble: a statue with a tall shield that stays between the character and the nearest foe, and strikes
 * whoever comes to it. When nobody does, it goes out for one blow and comes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the marble warrior. */
export const MARBLE_WARRIOR: AllyData = {
	spell: "marble-warrior",
	damage: "blunt",
	isElemental: false,
	speed: 82,
	life: { from: 6, to: 7 },
	guards: { front: 0.7, rest: 1 },
	isFirm: true,
	draws: 0.65,
	reach: 30,
	arc: 0.9,
	presses: 18,
	windup: 0.6,
	strike: 0.22,
	rest: 1.5,
	stands: { ahead: 24, near: 200, waits: 4, covers: 10 },
};
