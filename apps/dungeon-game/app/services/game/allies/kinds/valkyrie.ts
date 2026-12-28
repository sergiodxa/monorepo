/**
 * The valkyrie of Odin: she leaps at whoever is far away and thrusts her spear up close, writes a rune under
 * her foe every so often, and once in each call looks after a character who is about to fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the valkyrie: her thrust, and her leap at whoever is too far for it. */
export const VALKYRIE: AllyData = {
	spell: "valkyrie",
	damage: "pierce",
	isElemental: false,
	speed: 82,
	life: { from: 4.6, to: 5.4 },
	guards: { front: 0.6, rest: 1 },
	isFirm: false,
	draws: 1.15,
	reach: 38,
	arc: 0.5,
	presses: 62,
	windup: 0.42,
	strike: 0.2,
	rest: 0.95,
	rune: { every: 7, lasts: 3.5, radius: 30, slows: 1.2, share: 0.8 },
	rescues: { near: 34, takes: 1.1, treats: 1 },
	also: [
		{
			from: 46,
			reach: 104,
			arc: 0,
			presses: 0,
			windup: 0.55,
			strike: 0.36,
			rest: 1.1,
			pounce: { speed: 280, radius: 14 },
		},
	],
};
