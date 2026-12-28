/**
 * Castor, the brother of Pollux who boxes: quick bare fists beside the character, and harder ones on whoever they
 * are hitting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of Castor. */
export const CASTOR: AllyData = {
	spell: "castor",
	damage: "blunt",
	isElemental: false,
	speed: 76,
	life: { from: 5.6, to: 6.4 },
	guards: { front: 0.85, rest: 1 },
	isFirm: false,
	draws: 0.9,
	reach: 22,
	arc: 0.9,
	presses: 58,
	windup: 0.34,
	strike: 0.18,
	rest: 0.75,
	pairs: { within: 4, counts: 0.35, power: 1.5, dash: 2.2 },
};
