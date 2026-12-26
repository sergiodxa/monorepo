/**
 * The skeleton with a bow, which shoots from far away and holds the spot it is sent to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the archer. */
export const ARCHER: AllyData = {
	spell: "skeleton-archer",
	damage: "pierce",
	isElemental: false,
	speed: 60,
	life: { from: 2, to: 2.2 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1.5,
	reach: 160,
	arc: 0,
	presses: 0,
	windup: 0.5,
	strike: 0.15,
	rest: 0.6,
	shot: { speed: 270, radius: 8, range: 230, spread: 0.1, keeps: 84, holds: true },
};
