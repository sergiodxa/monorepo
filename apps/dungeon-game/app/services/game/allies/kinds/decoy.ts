/**
 * The numbers of the decoy: the character's own figure, which stands where it is called and has foes go for
 * it. It strikes nobody, and what lands on it is what hurts the foes around.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the decoy. */
export const DECOY: AllyData = {
	spell: "decoy",
	damage: "light",
	isElemental: false,
	isStill: true,
	lasts: 8,
	speed: 0,
	life: { from: 6.5, to: 7.2 },
	guards: { front: 1, rest: 1 },
	isFirm: true,
	draws: 0.2,
	reach: 0,
	arc: 0,
	presses: 0,
	windup: 0,
	strike: 0,
	rest: 0,
	burst: { radius: 36, share: 1 },
};
