/**
 * The numbers of the double: the character once more, who fights with whatever they hold. These are the ones
 * it has with a long sword; `twin.ts` changes them for every other weapon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the double. */
export const DOUBLE: AllyData = {
	spell: "double",
	damage: "slash",
	isElemental: false,
	isTwin: true,
	speed: 68,
	life: { from: 6, to: 6.6 },
	guards: { front: 0.9, rest: 1 },
	isFirm: false,
	draws: 0.8,
	reach: 26,
	arc: 1,
	presses: 45,
	windup: 0.42,
	strike: 0.2,
	rest: 0.98,
	burst: { radius: 42, share: 1.2 },
};
