/**
 * An empty suit of armor that walks: slow to fall, with a hammer in its gloves, and made to stand where a blow was going
 * to land.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the living armor. */
export const LIVING_ARMOR: AllyData = {
	spell: "living-armor",
	damage: "blunt",
	isElemental: false,
	speed: 54,
	life: { from: 6, to: 7 },
	guards: { front: 0.7, rest: 0.9 },
	isFirm: true,
	draws: 0.7,
	reach: 28,
	arc: 1.1,
	presses: 46,
	windup: 0.62,
	strike: 0.22,
	rest: 1.25,
};
