/**
 * The being of ice: it is as slow as it is hard, and the cold around it slows every foe that comes near, so
 * whoever stands beside it has time for everything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the being of ice. */
export const ICE_ELEMENTAL: AllyData = {
	spell: "ice-elemental",
	damage: "ice",
	isElemental: true,
	speed: 38,
	life: { from: 8, to: 9 },
	guards: { front: 0.9, rest: 0.9 },
	isFirm: true,
	draws: 0.65,
	reach: 32,
	arc: 1,
	presses: 34,
	windup: 0.8,
	strike: 0.25,
	rest: 1.3,
	burst: { radius: 50, share: 1.2 },
	chill: { radius: 52, wider: 72, slows: 0.6 },
};
