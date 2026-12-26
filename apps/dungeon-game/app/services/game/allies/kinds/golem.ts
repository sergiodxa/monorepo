/**
 * The being of earth: slow, hard to stop, and with a blow that ends up shaking all the ground around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the golem. */
export const GOLEM: AllyData = {
	spell: "golem",
	damage: "blunt",
	isElemental: true,
	speed: 44,
	life: { from: 10, to: 11 },
	guards: { front: 0.8, rest: 0.8 },
	isFirm: true,
	draws: 0.55,
	reach: 32,
	arc: 1.2,
	presses: 42,
	windup: 0.75,
	strike: 0.25,
	rest: 1.4,
	ground: 40,
	burst: { radius: 48, share: 1.2 },
};
