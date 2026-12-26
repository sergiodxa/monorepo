/**
 * The being of fire: it goes first into a group, leaves embers wherever it walks so that whoever comes
 * after it burns, and bursts when it falls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the being of fire. */
export const FIRE_ELEMENTAL: AllyData = {
	spell: "fire-elemental",
	damage: "fire",
	isElemental: true,
	speed: 66,
	life: { from: 5.5, to: 6 },
	guards: { front: 1, rest: 1 },
	isFirm: true,
	draws: 0.7,
	reach: 28,
	arc: 1.1,
	presses: 60,
	windup: 0.5,
	strike: 0.22,
	rest: 1.05,
	ground: 38,
	burst: { radius: 54, share: 1.5 },
	trail: { apart: 12, radius: 12, lasts: 2.5, burns: 0.4 },
};
