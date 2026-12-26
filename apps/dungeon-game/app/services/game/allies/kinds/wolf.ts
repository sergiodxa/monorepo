/**
 * The wolf of nature: fast and light, it leaps at whoever stays away from the character or runs from them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the wolf. */
export const WOLF: AllyData = {
	spell: "wolf",
	damage: "slash",
	isElemental: false,
	speed: 98,
	life: { from: 2.3, to: 2.4 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1.1,
	reach: 44,
	arc: 0,
	presses: 58,
	windup: 0.4,
	strike: 0.2,
	rest: 0.85,
	pounce: { speed: 240, radius: 13 },
	hunts: { from: 80, counts: 0.3 },
};
