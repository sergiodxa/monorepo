/**
 * The being of air: it drags the foes around it together, blows them away at once and turns aside whatever
 * flies near it, so whoever stands behind it is out of reach of every archer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the being of air. */
export const AIR_ELEMENTAL: AllyData = {
	spell: "air-elemental",
	damage: "wind",
	isElemental: true,
	speed: 62,
	life: { from: 7, to: 7.5 },
	guards: { front: 1, rest: 1 },
	isFirm: true,
	draws: 0.9,
	reach: 32,
	arc: 1.5,
	presses: 40,
	windup: 0.8,
	strike: 0.22,
	rest: 1.1,
	ground: 44,
	shoves: 1.2,
	gathers: { radius: 64, wider: 88, pulls: 95, eye: 16 },
	turns: { near: 34, share: 0.8 },
};
