/**
 * The being of light: a lamp that stays with the character and gives them breath. It goes for nobody but
 * whoever comes near them, and its flash leaves foes unable to see more than it hurts them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the being of light. */
export const LIGHT_ELEMENTAL: AllyData = {
	spell: "light-elemental",
	damage: "light",
	isElemental: true,
	speed: 72,
	life: { from: 6, to: 6.5 },
	guards: { front: 1, rest: 1 },
	isFirm: true,
	draws: 1.35,
	reach: 44,
	arc: Math.PI,
	presses: 30,
	windup: 0.9,
	strike: 0.3,
	rest: 3.2,
	stays: 90,
	flashes: { radius: 58, wider: 80, blinds: 2.2 },
	tends: { radius: 90, stamina: { from: 7, to: 14 }, mana: { from: 0, to: 1.2 } },
};
