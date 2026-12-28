/**
 * The beast of plates and rivets that metal calls. It lowers its horns and runs in a straight line through
 * everybody on its way, and only what is solid ends its run.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the iron beast. */
export const IRON_BEAST: AllyData = {
	spell: "iron-beast",
	damage: "pierce",
	isElemental: false,
	speed: 58,
	life: { from: 7, to: 7.6 },
	guards: { front: 0.7, rest: 0.9 },
	isFirm: true,
	draws: 0.7,
	reach: 100,
	arc: 0,
	presses: 14,
	windup: 0.7,
	strike: 0.6,
	rest: 1.2,
	runs: { speed: 250, touch: 17, isCharge: true },
};
