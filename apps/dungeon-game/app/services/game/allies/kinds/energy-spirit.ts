/**
 * The being of energy: a light with no element that keeps its distance and shoots without rest. A little of the
 * mana it is made of goes back to the character with each shot that lands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the being of energy. All the mana it gives is less than what its spell costs. */
export const ENERGY_SPIRIT: AllyData = {
	spell: "energy-spirit",
	damage: "energy",
	isElemental: true,
	speed: 66,
	life: { from: 4, to: 4.6 },
	guards: { front: 1, rest: 1 },
	isFirm: true,
	draws: 1.2,
	reach: 125,
	arc: 0,
	presses: 0,
	windup: 0.26,
	strike: 0.1,
	rest: 0.34,
	shot: {
		speed: 210,
		radius: 9,
		range: 200,
		spread: 0.3,
		keeps: 60,
		holds: false,
		turns: 5,
	},
	feeds: { each: 0.4, most: 12, more: { each: 0.8, most: 22 } },
};
