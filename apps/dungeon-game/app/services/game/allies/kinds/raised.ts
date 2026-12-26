/**
 * The foe that rises again: what every one of them shares. How each moves and what it attacks with comes from
 * its species, so whoever is raised fights as it did against the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of a raised foe before its species gives it its own. */
export const RAISED: AllyData = {
	spell: "raise-fallen",
	damage: "darkness",
	isElemental: false,
	speed: 58,
	life: { from: 6, to: 6.6 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 0.9,
	reach: 26,
	arc: 0.9,
	presses: 45,
	windup: 0.45,
	strike: 0.2,
	rest: 1.2,
	burst: { radius: 40, share: 1 },
};
