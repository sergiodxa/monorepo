/**
 * The shadow: no foe ever notices it. It comes out of the dark right behind one, claws it and is gone, so it
 * hurts a lot and covers nobody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the shadow. */
export const SHADOW: AllyData = {
	spell: "shadow",
	damage: "darkness",
	isElemental: true,
	speed: 88,
	life: { from: 3.5, to: 4 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1,
	reach: 28,
	arc: 0.8,
	presses: 78,
	windup: 0.5,
	strike: 0.2,
	rest: 1.5,
	stalks: { within: 130, behind: 20, power: 1.6, veils: 0.2 },
};
