/**
 * The skeleton in a robe, whose darts of darkness learn to chase and to explode.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the mage. */
export const MAGE: AllyData = {
	spell: "skeleton-mage",
	damage: "darkness",
	isElemental: false,
	speed: 56,
	life: { from: 2.3, to: 2.5 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1.4,
	reach: 125,
	arc: 0,
	presses: 0,
	windup: 0.7,
	strike: 0.15,
	rest: 1.1,
	shot: {
		speed: 150,
		radius: 9,
		range: 190,
		spread: 0.26,
		keeps: 64,
		holds: false,
		turns: 3.2,
		burst: { radius: 26, share: 0.6 },
	},
};
