/**
 * The guardian of runes: a carved stone that stays where it rose and shoots whoever comes near. An order
 * has it come out of the ground somewhere else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the guardian of runes. */
export const SENTINEL: AllyData = {
	spell: "rune-guardian",
	damage: "pierce",
	isElemental: false,
	speed: 0,
	life: { from: 8, to: 9 },
	guards: { front: 0.8, rest: 0.8 },
	isFirm: true,
	isRooted: true,
	draws: 0.8,
	reach: 130,
	arc: 0,
	presses: 0,
	windup: 0.45,
	strike: 0.2,
	rest: 0.75,
	shot: {
		speed: 300,
		radius: 9,
		range: 190,
		spread: 0.14,
		keeps: 0,
		holds: true,
		burst: { radius: 26, share: 0.5 },
	},
};
